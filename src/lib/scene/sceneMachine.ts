import type { SessionMode } from '../../../shared/types';

export type SceneState =
  | { kind: 'intro'; totalQuestions: number; showSubtitles: boolean }
  | { kind: 'transition_to_tv'; totalQuestions: number; nextQuestionIndex: number; showSubtitles: boolean }
  | { kind: 'question'; totalQuestions: number; questionIndex: number; paused: boolean; showSubtitles: boolean }
  | { kind: 'outro'; totalQuestions: number; showSubtitles: boolean }
  | { kind: 'results'; totalQuestions: number; showSubtitles: boolean };

export type SceneAction =
  | { type: 'INTRO_ENDED'; reducedMotion: boolean }
  | { type: 'SKIP_INTRO'; reducedMotion: boolean }
  | { type: 'TRANSITION_DONE' }
  | { type: 'NEXT_QUESTION' }
  | { type: 'GO_TO_OUTRO' }
  | { type: 'OUTRO_ENDED' }
  | { type: 'SKIP_OUTRO' }
  | { type: 'TOGGLE_PAUSE'; mode: SessionMode }
  | { type: 'TOGGLE_SUBTITLES' }
  | { type: 'SET_TOTAL_QUESTIONS'; totalQuestions: number }
  | { type: 'RESUME_AT_QUESTION'; questionIndex: number };

export function createInitialSceneState(totalQuestions: number, showSubtitles = true): SceneState {
  return { kind: 'intro', totalQuestions: Math.max(1, totalQuestions), showSubtitles };
}

export function shouldPreloadOutro(state: SceneState): boolean {
  return state.kind === 'question' && state.questionIndex >= state.totalQuestions;
}

export function sceneReducer(state: SceneState, action: SceneAction): SceneState {
  switch (action.type) {
    case 'TOGGLE_SUBTITLES':
      return { ...state, showSubtitles: !state.showSubtitles };

    case 'SET_TOTAL_QUESTIONS': {
      const total = Math.max(1, action.totalQuestions);
      if (state.totalQuestions === total) return state;
      return { ...state, totalQuestions: total };
    }

    case 'INTRO_ENDED':
    case 'SKIP_INTRO': {
      if (state.kind !== 'intro') return state;
      if (action.reducedMotion) {
        return {
          kind: 'question',
          totalQuestions: state.totalQuestions,
          questionIndex: 1,
          paused: false,
          showSubtitles: state.showSubtitles,
        };
      }
      return {
        kind: 'transition_to_tv',
        totalQuestions: state.totalQuestions,
        nextQuestionIndex: 1,
        showSubtitles: state.showSubtitles,
      };
    }

    case 'TRANSITION_DONE': {
      if (state.kind !== 'transition_to_tv') return state;
      return {
        kind: 'question',
        totalQuestions: state.totalQuestions,
        questionIndex: state.nextQuestionIndex,
        paused: false,
        showSubtitles: state.showSubtitles,
      };
    }

    case 'NEXT_QUESTION': {
      if (state.kind !== 'question') return state;
      if (state.questionIndex < state.totalQuestions) {
        return {
          kind: 'question',
          totalQuestions: state.totalQuestions,
          questionIndex: state.questionIndex + 1,
          paused: false,
          showSubtitles: state.showSubtitles,
        };
      }
      return {
        kind: 'outro',
        totalQuestions: state.totalQuestions,
        showSubtitles: state.showSubtitles,
      };
    }

    case 'GO_TO_OUTRO':
      return {
        kind: 'outro',
        totalQuestions: state.totalQuestions,
        showSubtitles: state.showSubtitles,
      };

    case 'OUTRO_ENDED':
    case 'SKIP_OUTRO':
      if (state.kind !== 'outro') return state;
      return {
        kind: 'results',
        totalQuestions: state.totalQuestions,
        showSubtitles: state.showSubtitles,
      };

    case 'TOGGLE_PAUSE':
      if (state.kind !== 'question' || action.mode !== 'practice') return state;
      return { ...state, paused: !state.paused };

    case 'RESUME_AT_QUESTION': {
      const clamped = Math.min(Math.max(1, action.questionIndex), state.totalQuestions);
      return {
        kind: 'question',
        totalQuestions: state.totalQuestions,
        questionIndex: clamped,
        paused: false,
        showSubtitles: state.showSubtitles,
      };
    }
  }
}
