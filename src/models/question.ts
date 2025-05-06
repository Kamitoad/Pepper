export interface Question {
    id: string;
    question: string;
    type: 'text' | 'singleChoice';
    choices?: { id: string; text: string }[];
}

export interface RawQuestion {
    questionId: string;
    question: string;
    type: 'text' | 'singleChoice';
    questions_choice?: {
        choice1: string;
        choice2: string;
        choice3: string;
    };    // kein Array mehr
}