import * as Sentry from "@sentry/node";
import { Request, Response } from "express";
import { prisma } from "../configs/prisma.js";
import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs';
import path from "path";
import axios from "axios";

// ✅ Pollinations AI - Free, No API Key needed
const generateImage = async (
  productImagePath: string,
  modelImagePath: string,
  userPrompt: string
): Promise<Buffer> => {
  const prompt = encodeURIComponent(
    `Professional ecommerce photo, person holding product, studio lighting, photo realistic. ${userPrompt || ''}`
  );

  const response = await axios.get(
    `https://image.pollinations.ai/prompt/${prompt}?width=768&height=1024&nologo=true`,
    { responseType: 'arraybuffer' }
  );

  return Buffer.from(response.data);
};

export const createProject = async (req: Request, res: Response) => {
  let tempProjectId: string = '';
  const { userId } = req.auth();
  let isCreditDeducted = false;

  const {
    name = 'New Project',
    aspectRatio,
    userPrompt,
    productName,
    productDescription,
    targetlength = 5
  } = req.body;

  const images: any = req.files;
  if (images.length < 2 || !productName) {
    return res.status(400).json({ message: "Please upload at least 2 images" });
  }

  const user = await prisma.user.findUnique({
    where: { id: userId }
  })
  if (!user || user.credits < 5) {
    return res.status(401).json({ message: "Insufficient credits" });
  }

  await prisma.user.update({
    where: { id: userId },
    data: { credits: { decrement: 5 } }
  }).then(() => { isCreditDeducted = true })

  try {
    let uploadedImages = await Promise.all(
      images.map(async (item: any) => {
        let result = await cloudinary.uploader.upload(item.path, {
          resource_type: 'image',
        });
        return result.secure_url;
      })
    )

    const project = await prisma.project.create({
      data: {
        name,
        userId,
        productName,
        productDescription,
        userPrompt,
        aspectRatio,
        targetLength: parseInt(targetlength as string) || 5,
        uploadedImages,
        isGenerating: true
      }
    })
    tempProjectId = project.id;

    const finalBuffer = await generateImage(
      images[0].path,
      images[1].path,
      userPrompt
    );

    const base64Image = `data:image/png;base64,${finalBuffer.toString('base64')}`
    const uploadResult = await cloudinary.uploader.upload(base64Image, { resource_type: 'image' });

    await prisma.project.update({
      where: { id: project.id },
      data: {
        generatedImage: uploadResult.secure_url,
        isGenerating: false
      }
    })

    res.json({ projectId: project.id })

  } catch (error: any) {
    if (tempProjectId) {
      await prisma.project.update({
        where: { id: tempProjectId },
        data: { isGenerating: false, error: error.message }
      })
    }
    if (isCreditDeducted) {
      await prisma.user.update({
        where: { id: userId },
        data: { credits: { increment: 5 } }
      })
    }
    Sentry.captureException(error);
    res.status(500).json({ message: error.message });
  }
}

export const createVideo = async (req: Request, res: Response) => {
  const { userId } = req.auth();
  const { projectId } = req.body;
  let isCreditDeducted = false;

  const user = await prisma.user.findUnique({
    where: { id: userId }
  })
  if (!user || user.credits < 10) {
    return res.status(401).json({ message: "Insufficient credits" })
  }

  await prisma.user.update({
    where: { id: userId },
    data: { credits: { decrement: 10 } }
  }).then(() => { isCreditDeducted = true });

  try {
    const project = await prisma.project.findUnique({
      where: { id: projectId }
    })

    if (!project || project.userId !== userId) {
      return res.status(404).json({ message: "Project not found" })
    }
    if (project.isGenerating) {
      return res.status(400).json({ message: "Generation in progress" })
    }
    if (project.generatedVideo) {
      return res.json({ message: "Video already generated" })
    }
    if (!project.generatedImage) {
      throw new Error("Generated image not found")
    }

    await prisma.project.update({
      where: { id: projectId },
      data: { isGenerating: true }
    })

    const RunwayML = await import('@runwayml/sdk');
    const client = new RunwayML.default({
      apiKey: process.env.RUNWAYML_API_SECRET
    });

    const prompt = `Person showcasing ${project.productName}. ${project.productDescription || ''}. Professional UGC video, studio lighting.`

    const imageToVideo = await client.imageToVideo.create({
      model: 'gen4_turbo',
      promptImage: project.generatedImage,
      promptText: prompt,
      ratio: project.aspectRatio === '9:16' ? '720:1280' : '1280:720',
      duration: 5,
    });

    let task: any = await client.tasks.retrieve(imageToVideo.id);

    while (task.status !== 'SUCCEEDED' && task.status !== 'FAILED') {
      console.log("Waiting for video generation...", task.status);
      await new Promise((resolve) => setTimeout(resolve, 10000));
      task = await client.tasks.retrieve(imageToVideo.id);
    }

    if (task.status === 'FAILED') {
      throw new Error("Video generation failed");
    }

    const videoUrl = task.output?.[0];
    if (!videoUrl) {
      throw new Error("No video URL in response");
    }

    const filename = `${userId}-${Date.now()}.mp4`;
    const filepath = path.join('videos', filename);
    fs.mkdirSync('videos', { recursive: true });

    const videoResponse = await axios.get(videoUrl, { responseType: 'arraybuffer' });
    fs.writeFileSync(filepath, Buffer.from(videoResponse.data));

    const uploadResult = await cloudinary.uploader.upload(filepath, {
      resource_type: 'video',
    });

    await prisma.project.update({
      where: { id: projectId },
      data: {
        generatedVideo: uploadResult.secure_url,
        isGenerating: false
      }
    })

    fs.unlinkSync(filepath);
    res.json({ message: "Video generated successfully", videoUrl: uploadResult.secure_url })

  } catch (error: any) {
    console.log("VIDEO ERROR:", error.message); // ✅ error log
    await prisma.project.update({
      where: { id: projectId },
      data: { isGenerating: false, error: error.message }
    })
    if (isCreditDeducted) {
      await prisma.user.update({
        where: { id: userId },
        data: { credits: { increment: 10 } }
      })
    }
    Sentry.captureException(error);
    res.status(500).json({ message: error.message });
  }
}

export const getAllPublishedProjects = async (req: Request, res: Response) => {
  try {
    const projects = await prisma.project.findMany({
      where: { isPublished: true }
    })
    res.json({ projects })

  } catch (error: any) {
    Sentry.captureException(error);
    res.status(500).json({ message: error.message });
  }
}

export const deleteProject = async (req: Request, res: Response) => {
  try {
    const { userId } = req.auth();
    const projectId = req.params.projectId as string;

    const project = await prisma.project.findUnique({
      where: { id: projectId }
    })
    if (!project || project.userId !== userId) {
      return res.status(404).json({ message: "Project not found" })
    }
    await prisma.project.delete({
      where: { id: projectId }
    })
    res.json({ message: "Project deleted successfully" })

  } catch (error: any) {
    Sentry.captureException(error);
    res.status(500).json({ message: error.message });
  }
}