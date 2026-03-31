import { Request, Response } from 'express';
import * as Sentry from "@sentry/node";
import { prisma } from '../configs/prisma.js';


// get user credits
export const getUserCredits = async (req: Request, res: Response) => {
  try {
    const { userId } = req.auth();
    if (!userId) { return res.status(401).json({ message: "Unauthorized" }) }

    const user = await prisma.user.findUnique({
      where: { id: userId },
    })
    res.json({ credits: user?.credits });

  } catch (error:any) {
    Sentry.captureException(error);
    res.status(500).json({message: error.message || error.code});
  }
}

// get ALL user projects
export const getAllprojects = async (req: Request, res: Response) => {
  try {
    const { userId } = req.auth();
    const projects = await prisma.project.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' }
    })
    res.json({ projects });

  } catch (error:any) {
    Sentry.captureException(error);
    res.status(500).json({message: error.message || error.code});

  }
}

// get project by id
export const getProjectById = async (req: Request, res: Response) => {
  try {
    const { userId } = req.auth();
    const projectId = req.params.projectId as string;

    const project = await prisma.project.findUnique({
      where: { id: projectId }
    })
    if (!project || project.userId !== userId) {
      return res.status(404).json({ message: "Project not found" })
    }
    res.json({ project });

  } catch (error:any) {
    Sentry.captureException(error);
    res.status(500).json({message: error.message || error.code});
  }
};

// publish/unpublish project
export const toggleProjectPublic = async (req: Request, res: Response) => {
  try {
    const { userId } = req.auth();
    const projectId = req.params.projectId as string;

    const project = await prisma.project.findUnique({
      where: { id: projectId }
    })
    if (!project || project.userId !== userId) {
      return res.status(404).json({ message: "Project not found" })
    }
    if (!project?.generatedImage && !project?.generatedVideo) {
      return res.status(400).json({ message: "image or video not generated" })
    }

    const updated = await prisma.project.update({
      where: { id: projectId },
      data: { isPublished: !project.isPublished }
    });

    res.json({ project: updated });

  } catch (error:any) {
    Sentry.captureException(error);
    res.status(500).json({message: error.message || error.code});
  }
}