import User from "../models/User.js"
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'

const generateToken = (userId) =>
  jwt.sign({ userId: userId.toString() }, process.env.JWT_SECRET, { expiresIn: "30d" });

const userPublic = (user) =>
  user
    ? {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        image: user.image,
      }
    : null;

//Register User
export const registerUser = async (req , res) => {
    try {
        const{name,email,password} = req.body
        if (!name || !email || !password || password.length < 8) {
            return res.json({success:false,message:'Fill all the Fields'})
        }
        const userExists = await User.findOne({email})
        if (userExists) {
            return res.json({success:false,message:'User already exists'})
        }
        const hashedPassword = await bcrypt.hash(password,10)
        const created = await User.create({ name, email, password: hashedPassword })
        const user = await User.findById(created._id).select("-password")
        const token = generateToken(user._id)
        res.json({ success: true, token, user: userPublic(user) })
    } catch (error) {
        console.log(error.message);
        res.json({success:false,message:error.message})
    }
}
//Login User
export const loginUser = async (req , res) => {
    try {
        const{email,password}=req.body
        const user = await User.findOne({ email })
        if (!user) {
            return res.json({success:false,message:"user not found"})
        }
        const isMatch = await bcrypt.compare(password, user.password)
        if (!isMatch) {
            return res.json({success:false,message:"Invalid Credentials"})
        }
        const token = generateToken(user._id)
        res.json({ success: true, token, user: userPublic(user) })
    } catch (error) {
        console.log(error.message);
        res.json({success:false, message:error.message})
    }
}
//Get user data using Token(JWT)
export const getUserData = async (req , res) => {
    try {
        const { user } = req;
        res.json({ success: true, user: userPublic(user) })
    } catch (error) {
        console.log(error.message);
        res.json({success:false, message:error.message})
    }
}