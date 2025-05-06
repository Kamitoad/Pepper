import {ReactNode, useEffect, useState} from 'react'
import {useRouter, useSegments} from 'expo-router'
import {useAuth} from '../services/Auth'
import {supabase} from '../utils/supabase'

function useProfileCompleted(userId?: string) {
    const [completed, setCompleted] = useState<boolean | null>(null)

    useEffect(() => {
        const fetchProfileCompleted = async () => {
            if (!userId) {
                setCompleted(false)
                return
            }

            const { data, error } = await supabase
              .from('profiles')
              .select('questionnaire_completed')
              .eq('profileId', userId)
              .single()

            setCompleted(!error && !!data?.questionnaire_completed)
        }

        fetchProfileCompleted()
    }, [userId])

    return completed
}

function useProfileSetup(userId?: string) {
    const [completed, setCompleted] = useState<boolean | null>(null)

    useEffect(() => {
        const fetchProfileSetup = async () => {
            if (!userId) {
                setCompleted(false)
                return
            }

            const { data, error } = await supabase
              .from('profiles')
              .select('profile_completed')
              .eq('profileId', userId)
              .single()

            setCompleted(!error && !!data?.profile_completed)
        }

        fetchProfileSetup()
    }, [userId])

    return completed
}


export default function AuthGate({children}: { children: ReactNode }) {
    const {session} = useAuth()
    const questionaireDone = useProfileCompleted(session?.user?.id)
    const profileCompleted = useProfileSetup(session?.user?.id)
    const segments = useSegments()
    const router = useRouter()

    const inAuth = segments[0] === 'login'
    const atQuestion = segments.includes('questionaire')
    const currentPage = segments[segments.length - 1] || '' // letzter sichtbarer Pfad
    let target: string | undefined

    if (!session && !inAuth) {
        target = '/login'
    } else if (session && !questionaireDone && !profileCompleted) {
        target = '/CompleteProfile'
    } else if (session && !questionaireDone && profileCompleted && !atQuestion) {
        target = '/questionaire'
    } else if (session && questionaireDone && (inAuth || atQuestion)) {
        target = '/'
    }

    console.log(`Aktueller Pfad: ${currentPage}, Zielpfad: ${target}`)

    const targetPage = target?.replace('/', '') || ''

    useEffect(() => {
        if (
          session !== undefined &&
          questionaireDone !== null &&
          profileCompleted !== null &&
          target &&
          currentPage !== targetPage
        ) {
            router.replace(target)
        }
    }, [session, questionaireDone, profileCompleted, target, currentPage])

    if (
      session === undefined ||
      questionaireDone === null ||
      profileCompleted === null
    ) {
        return null
    }

    if (target && currentPage !== targetPage) {
        return null
    }

    return <>{children}</>
}
