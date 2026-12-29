import type { Chat } from '../hooks/useChat'

type Props = { session: Chat['session'] }

export function ConnectionNotice({ session }: Props) {
  const { status, attempt, inRoom, retry, leave } = session
  if (!status || status === 'ready') return null

  return (
    <div role="status" className="bg-amber-50 text-amber-900 p-3 text-sm text-center">
      {status === 'failed' ? (
        <>Unable to connect. <button type="button" className="underline" onClick={retry}>Try again</button></>
      ) : (
        <>{status === 'joining' ? 'Loading room' : status === 'retrying' ? 'Retrying' : 'Connecting'}… (attempt {attempt})</>
      )}
      {!inRoom && <button type="button" className="ml-3 underline" onClick={leave}>Cancel</button>}
    </div>
  )
}
