import api from "../../services/api";

export async function   getAllInternship(){

    const response = await api.get("/internships");
    return response.data;
}

export async function getInternshipById(id){

    const response = await api.get(`/internships/${id}`);
    return response.data.data;
}

export async function createInternship(data){

    const response = await api.post("/internships", data);
    return response.data.data;
}

