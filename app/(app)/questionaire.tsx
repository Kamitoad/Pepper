import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  ImageBackground,
  Dimensions,
  Alert,
} from 'react-native';
import { IconButton, Text } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/services/Auth';
import { supabase } from '../../src/utils/supabase';
import { submitQuestionnaire } from '../../src/services/questionaire';
import { RawQuestion, Question } from '../../src/models/Question';
import { textStyles, bigHighlightedText } from '../../src/styles/fontStyles';
import SecondaryButton from '../../src/components/SecondaryButton';
import SelectButton from '../../src/components/SelectButton';
import CustomInputfield from '../../src/components/FormElements/CustomInputfield';
import LoadingScreen from '../../src/components/LoadingScreen';
import InfoModal, { InfoModalPage } from '../../src/components/InfoModal';
import HomeButton from '../../src/components/Navigation/HomeButton';
import ConfirmModal from '../../src/components/FormElements/ConfirmModal';

export default function Questionnaire() {
  const { session } = useAuth();
  const router = useRouter();

  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [phase, setPhase] = useState<
    'questions' | 'submitting' | 'success' | 'error'
  >('questions');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showPromptModal, setShowPromptModal] = useState(false);
  const [hasResponses, setHasResponses] = useState<boolean>(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // check if the user already has question_responses in their profile
  const checkQuestionResponses = useCallback(async (): Promise<boolean> => {
    // query the profiles table for question_responses
    const { data, error } = await supabase
      .from('profiles')
      .select('question_responses')
      .eq('profile_id', session?.user?.id)
      .single();

    if (error) {
      console.error('Error fetching question_responses:', error);
      return false;
    }
    // return true if the field is non-null / non-empty
    return !!data?.question_responses;
  }, [session]);

  useEffect(() => {
    // determine whether to show HomeButton
    if (session?.user?.id) {
      checkQuestionResponses().then(setHasResponses);
    }
  }, [session, checkQuestionResponses]);

  const helpPromptPages: InfoModalPage[] = [
    {
      title: 'Hinweis!',
      text: 'Hier wird mit einer KI gearbeitet. Alles was in dieses Feld eingegeben wird, wird direkt an eine KI weitergegeben und verarbeitet.',
    },
    {
      title: 'Tipps zum Prompting',
      text:
        'Achte darauf möglichst konkret und präzise deine Wünsche zu formulieren. \n\n ' +
        'Beispiel: \n ❌ "morgens arbeiten"  \n ✅ "Von 9-15 Uhr ist Arbeitszeit, danach..."',
    },
    {
      title: 'Warum wird es benötigt?',
      text: 'Der Kennenlernbogen dient dazu, Angaben über dich, die für die Verarbeitung von manchen Funktionen wichtig sind, zu erfassen.',
    },
  ];

  // fetchQuestions.tsx
  const fetchQuestions = useCallback(async () => {
    try {
      const { data, error } = await supabase.from('questions').select(`
        questionId:question_id,
        question,
        type,
        questions_choice:questions_choice(
          choice1:choice_1,
          choice2:choice_2,
          choice3:choice_3
        )
      `);

      if (error) {
        throw error;
      }
      if (!data) {
        throw new Error('No questions loaded');
      }

      /* rest of your mapping logic stays exactly the same */
      const formatted: Question[] = data.map(q => {
        let choiceSource = q.questions_choice as
          | { choice1: string; choice2: string; choice3: string }
          | { choice1: string; choice2: string; choice3: string }[]
          | null;

        if (Array.isArray(choiceSource)) {
          choiceSource = choiceSource[0] ?? null;
        }

        const choices = choiceSource
          ? [
              { id: `${q.questionId}-1`, text: choiceSource.choice1 },
              { id: `${q.questionId}-2`, text: choiceSource.choice2 },
              { id: `${q.questionId}-3`, text: choiceSource.choice3 },
            ]
          : undefined;

        return {
          id: q.questionId.toString(),
          question: q.question,
          type: q.type,
          choices,
        };
      });

      setQuestions(formatted);
    } catch (err: any) {
      console.error('>> fetchQuestions: Error loading questions:', err.message);
      setErrorMsg(err.message);
      setPhase('error');
    }
  }, []);

  useEffect(() => {
    fetchQuestions();
  }, [fetchQuestions]);

  const handleNext = () => {
    if (!questions) return;
    const q = questions[currentIndex];
    // only allow next if answered
    if (!answers[q.id]) return;
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(i => i + 1);
    } else {
      submitAll();
    }
  };

  const handleHomeAccept = async () => {
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ questionnaire_completed: true })
      .eq('profile_id', session.user.id);
    if (updateError) {
      console.error('Failed to save questionnaire completion:', updateError);
      return;
    }
    router.replace('/');
  };

  const handleBack = () => {
    if (currentIndex > 0) {
      setCurrentIndex(i => i - 1);
    }
  };

  const handleHome = () => {
    setShowConfirmModal(true);
  };

  const submitAll = async () => {
    if (!session?.user?.id) return;
    setPhase('submitting');
    setErrorMsg(null);

    try {
      await submitQuestionnaire(answers, questions!, session.user.id);
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ questionnaire_completed: true })
        .eq('profile_id', session.user.id);
      if (updateError) throw updateError;
      setPhase('success');
    } catch (err: any) {
      console.error('Submission failed:', err);
      setErrorMsg(err.message);
      setPhase('error');
    }
  };

  if (phase === 'submitting') {
    return (
      <ImageBackground
        source={require('../../src/assets/profile_bg_short.png')}
        style={styles.infoBackground}
      >
        <View style={styles.container}>
          <LoadingScreen />
        </View>
      </ImageBackground>
    );
  }

  if (phase === 'success') {
    return (
      <ImageBackground
        source={require('../../src/assets/profile_bg_short.png')}
        style={styles.infoBackground}
      >
        <View style={styles.container}>
          <Text style={styles.statusText}>
            🎉 Erfolgreich! Deine Antworten wurden gespeichert.
          </Text>
          <SecondaryButton
            title="Zur Startseite"
            onPress={() => router.replace('/')}
          />
        </View>
      </ImageBackground>
    );
  }

  if (phase === 'error') {
    return (
      <ImageBackground
        source={require('../../src/assets/profile_bg_short.png')}
        style={styles.infoBackground}
      >
        <View style={styles.container}>
          <Text style={styles.error}>Fehler: {errorMsg}</Text>
          <SecondaryButton title="Erneut versuchen" onPress={submitAll} />
        </View>
      </ImageBackground>
    );
  }

  if (!questions) {
    return (
      <View style={styles.container}>
        <LoadingScreen />
      </View>
    );
  }

  const q = questions[currentIndex];
  const currentAnswer = answers[q.id] ?? '';

  return (
    <ImageBackground
      source={require('../../src/assets/profile_bg_short.png')}
      style={styles.background}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          {hasResponses && (
            <HomeButton style={{ marginTop: 0 }} onPress={handleHome} />
          )}
          <Text
            variant="headlineLarge"
            style={[textStyles.subtitle, { marginTop: 60 }]}
          >
            Kennenlernbogen
          </Text>
          <InfoModal
            visible={showPromptModal}
            onClose={() => setShowPromptModal(false)}
            pages={helpPromptPages}
          />
          <ConfirmModal
            visible={showConfirmModal}
            title="Zur Startseite?"
            message="Deine nicht gespeicherten Änderungen werden verworfen."
            onCancel={() => setShowConfirmModal(false)}
            onConfirm={() => {
              setShowConfirmModal(false);
              handleHomeAccept();
            }}
          />
        </View>
        <View style={styles.container}>
          <Text style={bigHighlightedText}>{q.question}</Text>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              width: '80%',
            }}
          >
            <IconButton
              size={20}
              style={{
                borderWidth: 3,
                borderColor: '#111c2d',
                backgroundColor: '#617782',
                borderRadius: 40,
              }}
              icon="information"
              onPress={() => setShowPromptModal(true)}
              iconColor="white"
            />
            <Text
              onPress={() => setShowPromptModal(true)}
              style={{
                textDecorationLine: 'underline',
                marginLeft: 10,
                marginBottom: 20,
              }}
            >
              *Deine Antwort wird direkt an eine KI weitergegeben. Klicke hier
              für mehr Infos.
            </Text>
          </View>
          {q.type === 'singleChoice' && q.choices ? (
            q.choices.map(choice => (
              <SelectButton
                key={choice.id}
                title={choice.text}
                isSelected={currentAnswer === choice.text}
                onPress={() => {
                  setAnswers(prev => ({ ...prev, [q.id]: choice.text }));
                }}
              />
            ))
          ) : (
            <CustomInputfield
              placeholder="Deine Antwort"
              value={currentAnswer}
              onChangeText={text =>
                setAnswers(prev => ({ ...prev, [q.id]: text }))
              }
              multiline
              numberOfLines={4}
              style={{ minHeight: 100, textAlignVertical: 'top' }}
            />
          )}

          <View style={styles.buttons}>
            {currentIndex !== 0 ? (
              <SecondaryButton
                title="Zurück"
                onPress={handleBack}
                disabled={currentIndex === 0}
              />
            ) : (
              <Text style={styles.invisButton}>_</Text>
            )}
            <SecondaryButton
              title="Weiter"
              onPress={handleNext}
              disabled={!answers[q.id]}
            />
          </View>

          <Text style={styles.progress}>
            {currentIndex + 1} / {questions.length}
          </Text>
        </View>
      </ScrollView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  header: {
    marginTop: 20,
    marginBottom: Dimensions.get('window').height / 10,
  },
  scrollContainer: {
    flexGrow: 1,
  },
  infoBackground: {
    flex: 1,
    width: Dimensions.get('window').width,
    height: Dimensions.get('window').height,
    justifyContent: 'center',
    alignItems: 'center',
    resizeMode: 'cover',
    objectFit: 'contain',
  },
  background: {
    flex: 1,
    width: Dimensions.get('window').width,
    height: Dimensions.get('window').height,
    justifyContent: 'flex-start',
    alignItems: 'center',
    resizeMode: 'cover',
    objectFit: 'contain',
  },
  container: {
    padding: 14,
    justifyContent: 'center',
    textAlign: 'left',
    gap: 10,
  },
  statusText: {
    fontSize: 18,
    fontFamily: 'serif',
    textAlign: 'center',
    marginTop: 12,
  },
  invisButton: {
    color: 'transparent',
    paddingHorizontal: 60,
  },
  buttons: {
    marginTop: 10,
    flexDirection: 'row',
    justifyContent: 'space-around',
    gap: Dimensions.get('window').width / 8, //maybe delete
  },
  input: {
    borderWidth: 3,
    borderStyle: 'solid',
    borderColor: '#111c2d',
    backgroundColor: '#ecdfd8',
    borderRadius: 30,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    fontWeight: 'bold',
    fontFamily: 'serif',
    padding: 20,
    fontSize: 16,
  },
  progress: {
    textAlign: 'center',
    color: '#66666',
    fontWeight: 'bold',
    fontSize: 14,
  },
  error: {
    color: 'red',
    textAlign: 'center',
    marginBottom: 16,
  },
});
