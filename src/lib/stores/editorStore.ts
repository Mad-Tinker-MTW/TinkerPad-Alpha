import { writable } from 'svelte/store'
import type { EditorView } from '@codemirror/view'

export const activeEditorView = writable<EditorView | null>(null)
export const pendingScrollLine = writable<number | null>(null)
