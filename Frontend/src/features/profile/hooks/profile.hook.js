import { useContext, useEffect, useState } from "react";
import { getUserProfileAPI, updateUserProfileAPI } from "../services/user.api";
import { AuthContext } from "../../auth/authContext";

export const useProfile = () => {
    const { setUser: setAuthUser } = useContext(AuthContext);
    const [user, setUser] = useState(null);

    useEffect(() => {
        let active = true;

        getUserProfileAPI()
            .then((profile) => {
                if (active) setUser(profile);
            })
            .catch((err) => console.log(err));

        return () => {
            active = false;
        };
    }, []);

    // Returns true on success so the page can show the right message
    const updateUserProfile = async (data) => {
        try {
            const updatedProfile = await updateUserProfileAPI(data);
            setUser(updatedProfile);
            // Keep the logged-in user in sync so eligibility checks use the new values
            setAuthUser(updatedProfile);
            return true;
        } catch (err) {
            console.log(err);
            return false;
        }
    };

    return {
        user,
        updateUserProfile
    };
};

export default useProfile;
