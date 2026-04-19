import api from "../../services/api";


// Get user profile
export async function getUserProfileAPI() {

    try{
        const response = await api.get("/user/profile");
        return response.data.data;
    }catch(err){
        throw err;
    }
}

// Update user profile
export async function updateUserProfileAPI(data) {

    try{
        const response = await api.patch("/user/profile", data);
        return response.data.data;
    }catch(err){
        throw err;
    }   
}


