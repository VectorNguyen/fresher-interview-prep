import { describe, expect, it } from 'vitest';
import {
  createInitialSceneState,
  sceneReducer,
  shouldPreloadOutro,
} from '../../src/lib/scene/sceneMachine';

describe('src/lib/scene/sceneMachine (AC-V3-01, 02, 11)', () => {
  it('progresses intro -> transition_to_tv -> question(1..N) -> outro -> results', () => {
    let state = createInitialSceneState(3);
    expect(state).toEqual({ kind: 'intro', totalQuestions: 3, showSubtitles: true });

    state = sceneReducer(state, { type: 'INTRO_ENDED', reducedMotion: false });
    expect(state).toEqual({ kind: 'transition_to_tv', totalQuestions: 3, nextQuestionIndex: 1, showSubtitles: true });

    state = sceneReducer(state, { type: 'TRANSITION_DONE' });
    expect(state).toEqual({ kind: 'question', totalQuestions: 3, questionIndex: 1, paused: false, showSubtitles: true });
    expect(shouldPreloadOutro(state)).toBe(false);

    state = sceneReducer(state, { type: 'NEXT_QUESTION' });
    expect(state.kind === 'question' && state.questionIndex).toBe(2);
    expect(shouldPreloadOutro(state)).toBe(false);

    state = sceneReducer(state, { type: 'NEXT_QUESTION' });
    expect(state.kind === 'question' && state.questionIndex).toBe(3);
    expect(shouldPreloadOutro(state)).toBe(true);

    state = sceneReducer(state, { type: 'NEXT_QUESTION' });
    expect(state).toEqual({ kind: 'outro', totalQuestions: 3, showSubtitles: true });

    state = sceneReducer(state, { type: 'OUTRO_ENDED' });
    expect(state).toEqual({ kind: 'results', totalQuestions: 3, showSubtitles: true });
  });

  it('skips transition_to_tv when reducedMotion is true and supports SKIP_INTRO', () => {
    const start = createInitialSceneState(5);
    const skipped = sceneReducer(start, { type: 'SKIP_INTRO', reducedMotion: true });
    expect(skipped).toEqual({ kind: 'question', totalQuestions: 5, questionIndex: 1, paused: false, showSubtitles: true });
  });

  it('allows TOGGLE_PAUSE only in practice mode and toggles subtitles in any stage', () => {
    let q = sceneReducer(createInitialSceneState(3), { type: 'SKIP_INTRO', reducedMotion: true });
    q = sceneReducer(q, { type: 'TOGGLE_PAUSE', mode: 'exam' });
    expect(q.kind === 'question' && q.paused).toBe(false);

    q = sceneReducer(q, { type: 'TOGGLE_PAUSE', mode: 'practice' });
    expect(q.kind === 'question' && q.paused).toBe(true);

    q = sceneReducer(q, { type: 'TOGGLE_SUBTITLES' });
    expect(q.showSubtitles).toBe(false);
  });

  it('supports RESUME_AT_QUESTION for F5 reload without replaying intro', () => {
    const resumed = sceneReducer(createInitialSceneState(3), { type: 'RESUME_AT_QUESTION', questionIndex: 2 });
    expect(resumed).toEqual({ kind: 'question', totalQuestions: 3, questionIndex: 2, paused: false, showSubtitles: true });
  });

  it('syncs SET_TOTAL_QUESTIONS so 7-question sessions advance through Q6/Q7 and resume cleanly', () => {
    let state = createInitialSceneState(5);
    state = sceneReducer(state, { type: 'SET_TOTAL_QUESTIONS', totalQuestions: 7 });
    state = sceneReducer(state, { type: 'RESUME_AT_QUESTION', questionIndex: 6 });
    expect(state).toEqual({ kind: 'question', totalQuestions: 7, questionIndex: 6, paused: false, showSubtitles: true });
    state = sceneReducer(state, { type: 'NEXT_QUESTION' });
    expect(state).toEqual({ kind: 'question', totalQuestions: 7, questionIndex: 7, paused: false, showSubtitles: true });
    expect(shouldPreloadOutro(state)).toBe(true);
    state = sceneReducer(state, { type: 'NEXT_QUESTION' });
    expect(state).toEqual({ kind: 'outro', totalQuestions: 7, showSubtitles: true });
  });
});
