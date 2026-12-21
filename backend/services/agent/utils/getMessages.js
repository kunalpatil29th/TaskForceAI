import axios from "axios"
import { serviceUrl } from "../../../shared/utils/serviceUrl.js"

export const getMessages=async (conversationId)=>{
    try {
       const {data}=await axios.get(`${serviceUrl(process.env.CHAT_SERVICE, "Chat service")}/get-messages/${conversationId}`)
       return data
    } catch (error) {
        console.log(error)
        return null
    }
}
