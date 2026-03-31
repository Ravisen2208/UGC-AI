import  express  from "express";
import { getAllprojects, getProjectById, getUserCredits, toggleProjectPublic } from "../controllers/userController.js";
import { protect } from "../middleware/auth.js";

const userRouter = express.Router();
userRouter.get('/credits',protect ,getUserCredits)
userRouter.get('/projects',protect ,getAllprojects)
userRouter.get('/projects/:projectId',protect ,getProjectById)
userRouter.get('/publish/:projectId',protect ,toggleProjectPublic)

export default userRouter;