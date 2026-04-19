import {createBrowserRouter} from "react-router-dom"
import Login from "./features/auth/pages/Login"
import Register from "./features/auth/pages/Register"
import StudentDashboard from "./features/internship/pages/studentDashboard"
import ApplyPage from "./features/internship/pages/Apply.page"
import MyApplication from "./features/internship/pages/MyApplication.page"
import CreateInternshipPage from "./features/internship/pages/CreateIntership.page"
import ApplicantsPage from "./features/internship/pages/applicants.page"
import StatusPage from "./features/internship/pages/Status.page"
import Layout from "./components/Layout"
import AdminDashboardPage from "./features/internship/pages/AdminDashboard.page"
import ProfilePage from "./features/profile/pages/profile.page"


export const router = createBrowserRouter([

    {
        path: "/",
        element: <Layout />,
        children: [
            {
                index: true,
                element: <h1>"WELCOME TO MY PAGE"</h1>
            },
            {
                path: "/login",
                element: <Login />
            },
            {
                path: "/register",
                element: <Register />   
            },
            {
                path: "/student/dashboard",
                element: <StudentDashboard />   
            },
            {
                path: "/internships",
                element: <StudentDashboard />
            },
            {
                path: "/student/apply/:id",
                element: <ApplyPage />
            },
            {
                path: "/student/myApplication",
                element: <MyApplication />
            },
            {
                path: "/student/status",
                element: <StatusPage />
            },

            // Admin routes will be added here in the future
            {
                path: "/admin/dashboard",
                element: <AdminDashboardPage />
            },
            {
                path: "/admin/create-internship",
                element: <CreateInternshipPage />
            },
            {
                path: "/admin/internship/:id/applicants",
                element: <ApplicantsPage />
            },

            {
                path: "/student/profile",
                element: <ProfilePage />

            }
        ]
    }

]) 
