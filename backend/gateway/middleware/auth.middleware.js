import redis from "../../shared/redis/redis.js"

const getSessionUser = async (req) => {
    const sessionId=req.cookies?.session
    if(!sessionId) return null

    const session=await redis.get(`session-${sessionId}`)
    if(!session) return null

    return JSON.parse(session)
}

const protect=async (req,res,next) => {
    try {
        const user=await getSessionUser(req)
        if(!user){
            return res.status(401).json({message:"unauthorized"})
        }
        req.user=user
        next()
       
    } catch (error) {
        return res.status(500).json({message:`protect error ${error}`})
    }
}

export const optionalProtect=async (req,res,next) => {
    try {
        const user=await getSessionUser(req)
        if(!user) return res.status(200).json(null)

        req.user=user
        next()
    } catch (error) {
        return res.status(500).json({message:`optional protect error ${error}`})
    }
}

export default protect
