import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import ProtectedLayout from '@/components/Layout/ProtectedLayout'
import { AuthProvider, useAuth } from '@/context/AuthContext'
import Login from '@/pages/Authentication/Login'
import Dashboard from '@/pages/Protected/Dashboard'
import Employees from '@/pages/Protected/Employees'
import Users from '@/pages/Protected/Users'

function LoginRoute() {
    const { session, loading } = useAuth()
    if (!loading && session) return <Navigate to='/dashboard' replace />
    return <Login />
}

function AdminRoute() {
    const { isAdmin, loading } = useAuth()
    if (loading) return null
    return isAdmin ? <Outlet /> : <Navigate to='/dashboard' replace />
}

export default function Router() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <Routes>
                    <Route path='/' element={<Navigate to='/dashboard' replace />} />
                    <Route path='/login' element={<LoginRoute />} />
                    <Route element={<ProtectedLayout />}>
                        <Route path='/dashboard' element={<Dashboard />} />
                        <Route path='/employees' element={<Employees />} />
                        <Route element={<AdminRoute />}>
                            <Route path='/users' element={<Users />} />
                        </Route>
                    </Route>
                    <Route path='*' element={<Navigate to='/dashboard' replace />} />
                </Routes>
            </BrowserRouter>
        </AuthProvider>
    )
}