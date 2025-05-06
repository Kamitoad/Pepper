import {ReactNode, useEffect, useState} from 'react'
import {useRouter, useSegments} from 'expo-router'
import {useAuth} from '../services/Auth'
import {supabase} from '../utils/supabase'

function useProfileCompleted(userId?: string) {
    const [completed, setCompleted] = useState<boolean | null>(null)
    useEffect(() => {
        if (!userId) return setCompleted(false)
        supabase
            .from('profiles')
            .select('questionnaire_completed')
            .eq('profileId', userId)
            .single()
            .then(({data, error}) => {
                setCompleted(!error && !!data?.questionnaire_completed)
            })
    }, [userId])
    return completed
}

function useProfileSetup(userId?: string) {
    const [completed, setCompleted] = useState<boolean | null>(null)
    useEffect(() => {
        if (!userId) return setCompleted(false)
        supabase
            .from('profiles')
            .select('profile_completed')
            .eq('profileId', userId)
            .single()
            .then(({data, error}) => {
                setCompleted(!error && !!data?.profile_completed)
            })
    }, [userId])
    return completed
}

export default function AuthGate({children}: { children: ReactNode }) {
    const {session} = useAuth()
    const profileDone = useProfileCompleted(session?.user?.id)
    const profileFullyDone = useProfileSetup(session?.user?.id)
    const segments = useSegments()            // e.g. ['questionaire'] or [''] for '/'
    const router = useRouter()

    const inAuth = segments[0] === 'login'        // when you’re on `/login`
    const atQuestion = segments.includes('questionaire')

    let target: string | undefined
    if (!session && !inAuth) {
        target = '/login'
    } else if (session && !profileDone && !profileFullyDone) {
        target = '/CompleteProfile'
    } else if (session && profileFullyDone && !profileDone && !atQuestion) {
        target = '/questionaire'
    } else if (session && profileDone && (inAuth || atQuestion)) {
        target = '/'
    }

    useEffect(() => {
        if (session !== undefined && profileDone !== null && target) {
            router.replace(target)
        }
    }, [session, profileDone, target])

    // still waiting on session or profile check?
    if (session === undefined || profileDone === null) {
        return null
    }

    // if we already kicked off a replace()
    if (target) {
        return null
    }

    return <>{children}</>
}
