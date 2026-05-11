import {useCallback, useEffect, useRef, useState} from 'react';
import {socialApi} from '../api/socialApi';
import {MentionUser} from '../types';

export type TextSegment =
  | {type: 'text'; value: string}
  | {type: 'mention'; value: string; userId: string};

interface MentionComposerState {
  text: string;
  mentionQuery: string | null;
  mentionedUsers: MentionUser[];
  suggestions: MentionUser[];
  searching: boolean;
}

const DEBOUNCE_MS = 220;

const findMentionTrigger = (
  text: string,
  cursorPos: number,
): {start: number; query: string} | null => {
  const slice = text.slice(0, cursorPos);
  const isTriggerBoundary = (value?: string) =>
    !value || /\s/.test(value) || ',.()[]{}'.includes(value);

  for (let index = slice.length - 1; index >= 0; index -= 1) {
    const char = slice[index];

    if (char === '@') {
      const before = slice[index - 1];

      if (index === 0 || isTriggerBoundary(before)) {
        return {start: index, query: slice.slice(index + 1)};
      }

      return null;
    }

    if (/\s/.test(char)) {
      return null;
    }
  }

  return null;
};

export const useMentionComposer = () => {
  const [state, setState] = useState<MentionComposerState>({
    text: '',
    mentionQuery: null,
    mentionedUsers: [],
    suggestions: [],
    searching: false,
  });

  const cursorPosRef = useRef(0);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeRequestIdRef = useRef(0);
  const cancelledRef = useRef(false);

  const clearPendingSearch = useCallback(() => {
    cancelledRef.current = true;
    activeRequestIdRef.current += 1;

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
  }, []);

  const runSearch = useCallback(
    (query: string) => {
      clearPendingSearch();
      cancelledRef.current = false;
      setState(current => ({...current, searching: true}));

      const requestId = activeRequestIdRef.current + 1;
      activeRequestIdRef.current = requestId;

      debounceTimerRef.current = setTimeout(async () => {
        try {
          const results = await socialApi.searchMentionUsers(query.trim(), 8);

          if (!cancelledRef.current && requestId === activeRequestIdRef.current) {
            setState(current => ({
              ...current,
              suggestions: results,
              searching: false,
            }));
          }
        } catch {
          if (!cancelledRef.current && requestId === activeRequestIdRef.current) {
            setState(current => ({
              ...current,
              suggestions: [],
              searching: false,
            }));
          }
        }
      }, DEBOUNCE_MS);
    },
    [clearPendingSearch],
  );

  useEffect(() => clearPendingSearch, [clearPendingSearch]);

  const onTextChange = useCallback(
    (nextText: string) => {
      const cursor = nextText.length;
      cursorPosRef.current = cursor;

      const trigger = findMentionTrigger(nextText, cursor);

      if (!trigger) {
        clearPendingSearch();
        setState(current => ({
          ...current,
          text: nextText,
          mentionQuery: null,
          suggestions: [],
          searching: false,
        }));
        return;
      }

      setState(current => ({
        ...current,
        text: nextText,
        mentionQuery: trigger.query,
      }));
      runSearch(trigger.query);
    },
    [clearPendingSearch, runSearch],
  );

  const insertMention = useCallback(
    (user: MentionUser) => {
      clearPendingSearch();

      setState(current => {
        const cursor = cursorPosRef.current;
        const trigger = findMentionTrigger(current.text, cursor);

        if (!trigger) {
          return current;
        }

        const before = current.text.slice(0, trigger.start);
        const after = current.text.slice(cursor);
        const replacement = `@${user.displayName} `;
        const nextText = `${before}${replacement}${after}`;
        const mentionedUsers = current.mentionedUsers.some(item => item.id === user.id)
          ? current.mentionedUsers
          : [...current.mentionedUsers, user];

        cursorPosRef.current = before.length + replacement.length;

        return {
          ...current,
          text: nextText,
          mentionQuery: null,
          suggestions: [],
          searching: false,
          mentionedUsers,
        };
      });
    },
    [clearPendingSearch],
  );

  const clearComposer = useCallback(() => {
    clearPendingSearch();
    setState({
      text: '',
      mentionQuery: null,
      mentionedUsers: [],
      suggestions: [],
      searching: false,
    });
  }, [clearPendingSearch]);

  const parseSegments = useCallback(
    (rawText: string): TextSegment[] => {
      if (!rawText) {
        return [{type: 'text', value: ''}];
      }

      const segments: TextSegment[] = [];
      const regex = /@([\w][\w\s]{0,38}?\b)/g;
      let lastIndex = 0;
      let match: RegExpExecArray | null;

      while ((match = regex.exec(rawText)) !== null) {
        if (match.index > lastIndex) {
          segments.push({type: 'text', value: rawText.slice(lastIndex, match.index)});
        }

        const displayName = match[1].trim();
        const mentionedUser = state.mentionedUsers.find(user => user.displayName === displayName);

        segments.push({
          type: 'mention',
          value: `@${displayName}`,
          userId: mentionedUser?.id ?? '',
        });

        lastIndex = match.index + match[0].length;
      }

      if (lastIndex < rawText.length) {
        segments.push({type: 'text', value: rawText.slice(lastIndex)});
      }

      return segments;
    },
    [state.mentionedUsers],
  );

  return {
    text: state.text,
    onTextChange,
    mentionQuery: state.mentionQuery,
    mentionedUsers: state.mentionedUsers,
    suggestions: state.suggestions,
    searching: state.searching,
    insertMention,
    clearComposer,
    parseSegments,
  };
};
