const PASSPHRASE = import.meta.env.VITE_PHONE_ENCRYPTION_KEY as string | undefined
const PREFIX = 'enc:'

let keyPromise: Promise<CryptoKey> | null = null

function getKey(): Promise<CryptoKey> {
    if (!PASSPHRASE) throw new Error('Missing VITE_PHONE_ENCRYPTION_KEY')
    if (!keyPromise) {
        keyPromise = crypto.subtle
            .digest('SHA-256', new TextEncoder().encode(PASSPHRASE))
            .then((hash) => crypto.subtle.importKey('raw', hash, 'AES-GCM', false, ['encrypt', 'decrypt']))
    }
    return keyPromise
}

const toBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes))
const fromBase64 = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0))

export const isEncrypted = (value: string) => value.startsWith(PREFIX)

export async function encryptPhone(plain: string): Promise<string> {
    if (!plain || isEncrypted(plain)) return plain
    const key = await getKey()
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(plain)))
    return `${PREFIX}${toBase64(iv)}:${toBase64(cipher)}`
}

export async function decryptPhone(stored: string): Promise<string> {
    if (!stored || !isEncrypted(stored)) return stored
    try {
        const key = await getKey()
        const [ivPart, dataPart] = stored.slice(PREFIX.length).split(':')
        const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(ivPart) }, key, fromBase64(dataPart))
        return new TextDecoder().decode(plain)
    } catch {
        return '[unable to decrypt]'
    }
}