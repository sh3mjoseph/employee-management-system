import { Box, Flex, Spinner } from '@chakra-ui/react'
import { Navigate, Outlet } from 'react-router-dom'
import Header from '@/components/Layout/Header'
import { useAuth } from '@/context/AuthContext'

export default function ProtectedLayout() {
    const { session, loading } = useAuth()

    if (loading) {
        return (
            <Flex minH='100vh' align='center' justify='center'>
                <Spinner size='lg' />
            </Flex>
        )
    }
    if (!session) return <Navigate to='/login' replace />

    return (
        <Flex direction='column' minH='100vh' w='100%'>
            <Header />
            <Box as='main' flex='1' w='100%' p={{ base: 4, md: 6 }}>
                <Outlet />
            </Box>
        </Flex>
    )
}