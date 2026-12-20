import { signInWithPopup } from 'firebase/auth'
import { useState } from 'react'
import { auth, googleProvider } from '../../utils/firebase'
import api from '../../utils/axios'
import { FcGoogle } from "react-icons/fc";
import { useDispatch, useSelector } from 'react-redux';
import { setUserdata } from '../redux/userSlice';
import SideBar from '../components/SideBar';
import ChatArea from '../components/ChatArea';
import Artifact from '../components/Artifact';

function Home() {
    const {userData}=useSelector(state=>state.user)
    const dispatch=useDispatch()
    const [loginError, setLoginError] = useState("")
    const [isLoggingIn, setIsLoggingIn] = useState(false)

    const handleLogin = async (token) => {
        const { data } = await api.post("/api/auth/login", { token })
        dispatch(setUserdata(data))
    }


    const googleLogin = async () => {
        setLoginError("")
        setIsLoggingIn(true)

        try {
            const result = await signInWithPopup(auth, googleProvider)
            const token = await result.user.getIdToken()
            await handleLogin(token)
        } catch (error) {
            console.error("Google sign-in failed", error)

            if (error.response) {
                setLoginError(`Login failed (HTTP ${error.response.status}). Check the auth service.`)
            } else if (error.code === "auth/popup-closed-by-user") {
                setLoginError("Google sign-in was closed before it finished. Please try again.")
            } else if (error.code === "auth/popup-blocked") {
                setLoginError("Your browser blocked the Google sign-in popup. Allow popups and try again.")
            } else if (error.code === "auth/unauthorized-domain") {
                setLoginError("This site is not authorized in Firebase Authentication. Add localhost to Authorized domains.")
            } else if (error.isAxiosError) {
                setLoginError("Could not reach the login service. Check that the backend gateway is running and CORS allows this frontend.")
            } else {
                setLoginError(`Google sign-in failed (${error.code || "unknown error"}). Please try again.`)
            }
        } finally {
            setIsLoggingIn(false)
        }
    }
    return (
        <div className='h-screen  flex bg-[#0d0f14] text-white overflow-hidden'>

<SideBar/>
<ChatArea/>
<Artifact/>




{!userData &&   <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur'>
                <div className='w-[340px] bg-[#13151c] border border-white/[0.08] rounded-2xl p-7 flex flex-col gap-5'>
                    <div className='flex flex-col gap-1'>
                        <h2 className='text-[17px] font-semibold text-slate-100 tracking-tight'>Welcome to CortexAI</h2>
                        <p className='text-[13px] text-slate-500'>Please login to continue using the app.</p>
                    </div>

                    <button disabled={isLoggingIn} className='w-full flex items-center justify-center gap-3 py-[11px] rounded-xl text-sm font-medium text-black/90 bg-white hover:bg-gray-200 disabled:opacity-60 transition-all duration-150 cursor-pointer' onClick={googleLogin}>
                        <FcGoogle size={15} />
                        {isLoggingIn ? "Signing in..." : "Continue With Google"}
                    </button>
                    {loginError && <p role="alert" className='text-[12px] text-red-400'>{loginError}</p>}
                </div>
            </div>}
          
        </div>
    )
}

export default Home
