'use client'
import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { supabase, supabaseConfigurado } from '@/lib/supabase'
const Context = createContext({})
const configurationError =
  'El servicio de acceso está pendiente de configuración. Contacte al administrador.'
function authMessage(error) {
  const text = (error?.message || '').toLowerCase()
  if (text.includes('email not confirmed')) return 'Confirme su correo antes de iniciar sesión.'
  if (text.includes('invalid login')) return 'Correo o contraseña incorrectos.'
  if (text.includes('rate limit')) return 'Espere unos minutos antes de volver a intentarlo.'
  if (text.includes('already registered'))
    return 'Revise su correo o recupere el acceso a su cuenta.'
  return 'No se pudo completar la operación. Revise su conexión e inténtelo nuevamente.'
}
export function AuthProvider({ children }) {
  const [objUsuario, setUsuario] = useState(null),
    [objPerfil, setPerfil] = useState(null),
    [cargando, setCargando] = useState(true),
    [recuperando, setRecuperando] = useState(false),
    [errorPerfil, setErrorPerfil] = useState(null)
  const current = useRef(null),
    profileRequest = useRef(0)
  async function obtenerPerfil(id = current.current) {
    if (!id || !supabaseConfigurado) return
    const request = ++profileRequest.current
    setErrorPerfil(null)
    try {
      const { data, error } = await supabase
        .from('usuarios')
        .select('id,nombre,zona_geografica,rol,gestionar_catalogo')
        .eq('id', id)
        .single()
      if (current.current !== id || request !== profileRequest.current) return
      setPerfil(error ? null : data)
      if (error)
        setErrorPerfil(
          'No se pudo cargar su perfil. Revise su conexión o contacte al administrador.',
        )
    } catch {
      if (current.current === id && request === profileRequest.current)
        setErrorPerfil('No se pudo conectar para cargar su perfil. Vuelva a intentarlo.')
    }
  }
  useEffect(() => {
    let alive = true
    function receive(event, session) {
      if (!alive) return
      const id = session?.user?.id || null
      if (current.current !== id) {
        setPerfil(null)
        setErrorPerfil(null)
      }
      current.current = id
      setUsuario(session?.user || null)
      setCargando(false)
      if (event === 'PASSWORD_RECOVERY') setRecuperando(true)
      if (id)
        queueMicrotask(() => {
          if (alive) obtenerPerfil(id)
        })
    }
    if (!supabaseConfigurado) {
      queueMicrotask(() => receive('INITIAL_SESSION', null))
      return () => {
        alive = false
        current.current = null
      }
    }
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(receive)
    supabase.auth
      .getSession()
      .then(({ data }) => receive('INITIAL_SESSION', data.session))
      .catch(() => receive('INITIAL_SESSION', null))
    return () => {
      alive = false
      current.current = null
      subscription.unsubscribe()
    }
  }, [])
  async function checked(operation) {
    if (!supabaseConfigurado) throw new Error(configurationError)
    try {
      const { data, error } = await operation()
      if (error) throw error
      return data
    } catch (error) {
      throw new Error(authMessage(error))
    }
  }
  const iniciarSesion = (email, password) =>
    checked(() => supabase.auth.signInWithPassword({ email, password }))
  const registrarse = (email, password, nombre, zona_geografica) =>
    checked(() =>
      supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: window.location.origin + '/login',
          data: { nombre, zona_geografica },
        },
      }),
    )
  async function cerrarSesion() {
    await checked(() => supabase.auth.signOut({ scope: 'local' }))
    current.current = null
    setUsuario(null)
    setPerfil(null)
    setErrorPerfil(null)
    setRecuperando(false)
  }
  async function actualizarPerfil(nombre, zona_geografica) {
    const data = await checked(() =>
      supabase
        .from('usuarios')
        .update({ nombre, zona_geografica })
        .eq('id', current.current)
        .select('id,nombre,zona_geografica,rol,gestionar_catalogo')
        .single(),
    )
    setPerfil(data)
    return data
  }
  async function cambiarContrasena(password) {
    await checked(() => supabase.auth.updateUser({ password }))
    setRecuperando(false)
  }
  const recuperarContrasena = (email) =>
    checked(() =>
      supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin + '/login?recovery=true',
      }),
    )
  return (
    <Context.Provider
      value={{
        objUsuario,
        objPerfil,
        cargando,
        recuperando,
        errorPerfil,
        configurado: supabaseConfigurado,
        iniciarSesion,
        registrarse,
        cerrarSesion,
        actualizarPerfil,
        cambiarContrasena,
        recuperarContrasena,
        obtenerPerfil,
      }}
    >
      {children}
    </Context.Provider>
  )
}
export const useAuth = () => useContext(Context)
