import multer from "multer";

const storege = multer.diskStorage({})
const upload = multer({storage: storege})

export default upload;