import { useEffect, useState } from 'react'
import { requestToken, revoke, type Token } from './lib/auth'
import { listSubscriptions, type Channel } from './lib/youtube'

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined

export default function App() {
  const [token, setToken] = useState<Token | null>(null)
  const [channels, setChannels] = useState<Channel[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function signIn() {
    if (!CLIENT_ID) return
    setError(null)
    try {
      setToken(await requestToken(CLIENT_ID, true))
    } catch (e) {
      setError((e as Error).message)
    }
  }

  function signOut() {
    if (token) revoke(token)
    setToken(null)
    setChannels(null)
  }

  useEffect(() => {
    if (!token) return
    listSubscriptions(token.accessToken)
      .then(setChannels)
      .catch((e: Error) => setError(e.message))
  }, [token])

  if (!CLIENT_ID) {
    return (
      <main className="page">
        <h1>Feed</h1>
        <p>Set VITE_GOOGLE_CLIENT_ID in .env.local to your Google OAuth client ID.</p>
      </main>
    )
  }

  return (
    <main className="page">
      <header className="bar">
        <h1>Feed</h1>
        {token ? <button onClick={signOut}>Sign out</button> : null}
      </header>
      {error ? <p className="error">{error}</p> : null}
      {!token ? (
        <button className="primary" onClick={signIn}>Sign in with Google</button>
      ) : !channels ? (
        <p>Loading your subscriptions…</p>
      ) : (
        <>
          <p>{channels.length} subscriptions</p>
          <ul className="channels">
            {channels.map((c) => (
              <li key={c.id}>
                <img src={c.thumbnail} alt="" width={32} height={32} />
                {c.title}
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  )
}
