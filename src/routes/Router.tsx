import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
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
                        <Route path='/users' element={<Users />} />
                    </Route>
                    <Route path='*' element={<Navigate to='/dashboard' replace />} />
                </Routes>
            </BrowserRouter>
        </AuthProvider>
    )
}