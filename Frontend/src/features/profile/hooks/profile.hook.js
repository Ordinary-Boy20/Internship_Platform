import { useState, useEffect } from "react";
import { getUserProfileAPI, updateUserProfileAPI } from "../services/user.api";


export const useProfile = () => {

    const [user, setuser] = useState(null);

    const fetchUserProfile = async () => {
        try{
            const profileData = await getUserProfileAPI();
            setuser(profileData);
        }catch(err){
            console.log(err);
        }
    }

    const updateUserProfile = async (data) => {
        try{
            const updatedProfile = await updateUserProfileAPI(data);
            setuser(updatedProfile);
        }catch(err){
            console.log(err);
        }
}

    useEffect(() => {
        fetchUserProfile();
    }, [])

    return {
        user,
        updateUserProfile
    }

}

export default useProfile;