// EXAMPLE composable: the UI talks to server/api only, never to the database.
export interface NoteDto {
  id: string
  title: string
  body: string
  createdAt: string
}

export interface NotesPage {
  items: NoteDto[]
  total: number
  limit: number
  offset: number
}

export const NOTES_PAGE_SIZE = 10

export function useNotes() {
  const page = ref(1)
  const query = computed(() => ({ limit: NOTES_PAGE_SIZE, offset: (page.value - 1) * NOTES_PAGE_SIZE }))

  const { data, status, error, refresh } = useFetch<NotesPage>('/api/notes', { query, watch: [query] })

  async function createNote(input: { title: string, body?: string }) {
    await $fetch('/api/notes', { method: 'POST', body: input })
    page.value = 1
    await refresh()
  }

  return { page, data, status, error, refresh, createNote }
}
