import axios from "axios"
import { serviceUrl } from "../../../shared/utils/serviceUrl.js"

export const deductCredits=async (userId,agent)=>{
    try {
       const {data}=await axios.post(`${serviceUrl(process.env.AUTH_SERVICE, "Auth service")}/deduct-credits`,{userId,agent})
       return data
    } catch (error) {
        console.log(error)
        return null
    }
}
