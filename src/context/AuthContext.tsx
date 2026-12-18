/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { USER_TABLE, type AppUser } from '@/types/user'

interface AuthState {
    session: Session | null
    appUser: AppUser | null
    isAdmin: boolean
    loading: boolean
    signIn: (email: string, password: string) => Promise<string | null>
    signOut: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
    const [session, setSession] = useState<Session | null>(null)
    const [appUser, setAppUser] = useState<AppUser | null>(null)
    const [sessionLoading, setSessionLoading] = useState(true)
    const [profileLoading, setProfileLoading] = useState(false)

    useEffect(() => {
        supabase.auth.getSession().then(({ data }) => {
            setSession(data.session)
            setSessionLoading(false)
        })
        const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
        return () => sub.subscription.unsubscribe()
    }, [])

    useEffect(() => {
        const email = session?.user.email
        if (!email) {
            setAppUser(null)
            return
        }
        let cancelled = false
        setProfileLoading(true)
        supabase
            .from(USER_TABLE)
            .select('*')
            .eq('email', email.toLowerCase())
            .maybeSingle()
            .then(({ data }) => {
                if (cancelled) return
                setAppUser((data as AppUser | null) ?? null)
                setProfileLoading(false)
            })
        return () => {
            cancelled = true
        }
    }, [session?.user.email])

    const signIn = async (email: string, password: string) => {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
        return error ? error.message : null
    }

    const signOut = async () => {
        await supabase.auth.signOut()
    }

    return (
        <AuthContext.Provider
            value={{
                session,
                appUser,
                isAdmin: appUser?.is_admin === true,
                loading: sessionLoading || profileLoading,
                signIn,
                signOut,
            }}
        >
            {children}
        </AuthContext.Provider>
    )
}

export function useAuth() {
    const ctx = useContext(AuthContext)
    if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
    return ctx
}