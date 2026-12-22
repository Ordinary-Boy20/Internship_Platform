import { createBrowserRouter, Link } from "react-router-dom"
import Login from "./features/auth/pages/Login"
import Register from "./features/auth/pages/Register"
import ProtectedRoute from "./features/auth/ProtectedRoute"
import StudentDashboard from "./features/internship/pages/studentDashboard"
import Prep from "./features/prep/pages/Prep.page"
import Tracks from "./features/tracks/pages/Tracks.page"
import TrackModule from "./features/tracks/pages/TrackModule.page"
import TrackTest from "./features/tracks/pages/TrackTest.page"
import Roadmap from "./features/tracks/pages/Roadmap.page"
import Mock from "./features/prep/pages/Mock.page"
import StoryBank from "./features/prep/pages/StoryBank.page"
import JobPrep from "./features/prep/pages/JobPrep.page"
import Aptitude from "./features/prep/pages/Aptitude.page"
import Experiences from "./features/prep/pages/Experiences.page"
import Resumes from "./features/prep/pages/Resumes.page"
import TailorResume from "./features/prep/pages/TailorResume.page"
import Company from "./features/prep/pages/Company.page"
import Plans from "./features/prep/pages/Plans.page"
import PlanWorkspace from "./features/prep/pages/PlanWorkspace.page"
import CompanyResearch from "./features/prep/pages/CompanyResearch.page"
import Communication from "./features/prep/pages/Communication.page"
import Internships from "./features/prep/pages/Internships.page"
import ApplyPage from "./features/internship/pages/Apply.page"
import MyApplication from "./features/internship/pages/MyApplication.page"
import CreateInternshipPage from "./features/internship/pages/CreateIntership.page"
import ApplicantsPage from "./features/internship/pages/applicants.page"
import StatusPage from "./features/internship/pages/Status.page"
import Layout from "./components/Layout"
import AdminDashboardPage from "./features/internship/pages/AdminDashboard.page"
import ProfilePage from "./features/profile/pages/profile.page"
import ModulePage from "./features/modules/pages/modulePage"
import TopicPage from "./features/modules/pages/topicPage"
import Home from "./features/public/pages/Home.page"
import Notices from "./features/public/pages/Notices.page"
import Placements from "./features/public/pages/Placements.page"
import NotFound from "./features/public/pages/NotFound.page"
import AdminNotices from "./features/admin/pages/AdminNotices.page"

export const router = createBrowserRouter([

    {
        path: "/",
        element: <Layout />,
        children: [
            {
                index: true,
                element: <Home />
            },
            {
                path: "/notices",
                element: <Notices />
            },
            {
                path: "/placements",
                element: <Placements />
            },
            {
                path: "/login",
                element: <Login />
            },
            {
                path: "/register",
                element: <Register />
            },

            // Student routes
            {
                path: "/student/dashboard",
                element: <ProtectedRoute role="student"><StudentDashboard /></ProtectedRoute>
            },
            {
                path: "/internships",
                element: <ProtectedRoute role="student"><StudentDashboard /></ProtectedRoute>
            },
            {
                path: "/student/apply/:id",
                element: <ProtectedRoute role="student"><ApplyPage /></ProtectedRoute>
            },
            {
                path: "/student/myApplication",
                element: <ProtectedRoute role="student"><MyApplication /></ProtectedRoute>
            },
            {
                path: "/student/status",
                element: <ProtectedRoute role="student"><StatusPage /></ProtectedRoute>
            },
            {
                path: "/student/prep",
                element: <ProtectedRoute role="student"><Prep /></ProtectedRoute>
            },
            {
                path: "/student/tracks",
                element: <ProtectedRoute role="student"><Tracks /></ProtectedRoute>
            },
            {
                path: "/student/tracks/test/:id",
                element: <ProtectedRoute role="student"><TrackTest /></ProtectedRoute>
            },
            {
                path: "/student/tracks/:track/roadmap",
                element: <ProtectedRoute role="student"><Roadmap /></ProtectedRoute>
            },
            {
                path: "/student/tracks/:track/:module",
                element: <ProtectedRoute role="student"><TrackModule /></ProtectedRoute>
            },
            {
                path: "/student/mock",
                element: <ProtectedRoute role="student"><Mock /></ProtectedRoute>
            },
            {
                path: "/student/stories",
                element: <ProtectedRoute role="student"><StoryBank /></ProtectedRoute>
            },
            {
                path: "/student/job-prep",
                element: <ProtectedRoute role="student"><JobPrep /></ProtectedRoute>
            },
            {
                path: "/student/aptitude",
                element: <ProtectedRoute role="student"><Aptitude /></ProtectedRoute>
            },
            {
                path: "/student/company/:slug",
                element: <ProtectedRoute role="student"><Company /></ProtectedRoute>
            },
            {
                path: "/student/plans",
                element: <ProtectedRoute role="student"><Plans /></ProtectedRoute>
            },
            {
                path: "/student/communication",
                element: <ProtectedRoute role="student"><Communication /></ProtectedRoute>
            },
            {
                path: "/student/internships",
                element: <ProtectedRoute role="student"><Internships /></ProtectedRoute>
            },
            {
                path: "/student/company-research",
                element: <ProtectedRoute role="student"><CompanyResearch /></ProtectedRoute>
            },
            {
                path: "/student/plans/:id",
                element: <ProtectedRoute role="student"><PlanWorkspace /></ProtectedRoute>
            },
            {
                path: "/student/resumes/tailor",
                element: <ProtectedRoute role="student"><TailorResume /></ProtectedRoute>
            },
            {
                path: "/student/resumes",
                element: <ProtectedRoute role="student"><Resumes /></ProtectedRoute>
            },
            {
                path: "/student/experiences",
                element: <ProtectedRoute role="student"><Experiences /></ProtectedRoute>
            },
            {
                path: "/student/profile",
                element: <ProtectedRoute role="student"><ProfilePage /></ProtectedRoute>
            },
            {
                path: "/student/module/:moduleId",
                element: <ProtectedRoute role="student"><ModulePage /></ProtectedRoute>
            },
            {
                path: "/student/topic/:topicId",
                element: <ProtectedRoute role="student"><TopicPage /></ProtectedRoute>
            },

            // Admin routes
            {
                path: "/admin/dashboard",
                element: <ProtectedRoute role="admin"><AdminDashboardPage /></ProtectedRoute>
            },
            {
                path: "/admin/create-internship",
                element: <ProtectedRoute role="admin"><CreateInternshipPage /></ProtectedRoute>
            },
            {
                path: "/admin/notices",
                element: <ProtectedRoute role="admin"><AdminNotices /></ProtectedRoute>
            },
            {
                path: "/admin/internship/:id/applicants",
                element: <ProtectedRoute role="admin"><ApplicantsPage /></ProtectedRoute>
            },
            {
                path: "*",
                element: <NotFound />
            }
        ]
    }

])
