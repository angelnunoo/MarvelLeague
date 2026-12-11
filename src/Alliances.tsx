import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Flame, Shield, Star, Swords } from 'lucide-react'
import { supabase } from './supabase'

type Summary = { id: string; name: string; crest: 'flame' | 'shield' | 'star' }
type Alliance = Summary & {
  description: string; owner: boolean; manager: boolean; code: string | null; warCode: string
  members: { handle: string; points: number; self: boolean; owner: boolean; manager: boolean }[]
}
type Message = { id: number; handle: string; body: string }
type War = { id: string; duration: number; first_day: string | null; incoming: boolean; challenger: string; defender: string
  status: 'proposed' | 'declined' | 'scheduled' | 'active' | 'finished'; challenger_points: number; defender_points: number; mvp: string | null }
const icons = { flame: Flame, shield: Shield, star: Star }
const statuses = { proposed: 'Propuesta', declined: 'Rechazada', scheduled: 'Programada', active: 'En curso', finished: 'Terminada' }

export function Alliances() {
  const [list, setList] = useState<Summary[]>([])
  const [allianceId, setAllianceId] = useState('')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    let active = true
    if (supabase) void supabase.rpc('ml_alliances').then(({ data, error }) => {
      if (!active) return
      if (error) setStatus(error.message)
      else setList(data)
    })
    return () => { active = false }
  }, [revision])

  async function submit(event: FormEvent<HTMLFormElement>, command: string) {
    event.preventDefault()
    if (!supabase || busy) return
    const values = Object.fromEntries(new FormData(event.currentTarget).entries())
    setBusy(true)
    const { data, error } = await supabase.rpc('ml_alliance_action', { command, payload: values })
    setBusy(false)
    setStatus(error?.message ?? 'Alianza guardada.')
    if (!error) { setAllianceId(data); setRevision(value => value + 1) }
  }

  return <>
    <section className="panel game-panel">
      <h2>Mis alianzas</h2>
      <div className="account-actions">{list.map(group => {
        const Crest = icons[group.crest]
        return <button aria-pressed={group.id === allianceId} key={group.id} onClick={() => setAllianceId(group.id)}><Crest size={17} />{group.name}</button>
      })}</div>
      {!allianceId && <>
        <form className="game-form" onSubmit={event => void submit(event,'create')}>
          <label>Nombre de la nueva alianza<input name="name" minLength={3} maxLength={40} required /></label><button className="primary" disabled={busy}>Crear alianza</button>
        </form>
        <form className="game-form" onSubmit={event => void submit(event,'join')}>
          <label>Código de invitación<input name="code" minLength={12} maxLength={12} required /></label><button disabled={busy}>Unirme</button>
        </form>
      </>}
      <p role="status">{status}</p>
    </section>
    {allianceId && <AllianceView key={allianceId} id={allianceId} close={() => { setAllianceId(''); setRevision(value => value + 1) }} />}
  </>
}

function AllianceView({ id, close }: { id: string; close: () => void }) {
  const [group, setGroup] = useState<Alliance>()
  const [wars, setWars] = useState<War[]>([])
  const [messages, setMessages] = useState<Message[]>([])
  const [draft, setDraft] = useState('')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState(false)

  const load = useCallback(async () => {
    if (!supabase) return
    const [details, conflicts] = await Promise.all([
      supabase.rpc('ml_alliance', { alliance_id: id }),
      supabase.rpc('ml_alliance_wars', { alliance_id: id }),
    ])
    if (details.error || conflicts.error) setStatus(details.error?.message ?? conflicts.error?.message ?? '')
    else { setGroup(details.data); setWars(conflicts.data) }
  }, [id])
  const chat = useCallback(async (body?: string) => {
    if (!supabase) return
    const { data, error } = await supabase.rpc('ml_alliance_chat', { alliance_id: id, message_body: body ?? null })
    if (error) { setStatus(error.message); return }
    setMessages(data)
    if (body) setDraft('')
  }, [id])

  useEffect(() => {
    if (!supabase) return
    const client = supabase
    void load()
    void chat()
    const stream = client.channel('alliance:' + id)
      .on('postgres_changes', { schema: 'public', table: 'ml_alliance_messages', event: 'INSERT', filter: 'alliance=eq.' + id }, () => { void chat() })
      .subscribe()
    const backup = window.setInterval(() => { void chat(); void load() }, 15000)
    return () => { window.clearInterval(backup); void client.removeChannel(stream) }
  }, [id, load, chat])

  async function perform(command: string, values: Record<string, unknown> = {}, war = false) {
    if (!supabase || busy) return
    setBusy(true)
    const { error } = await supabase.rpc(war ? 'ml_war_action' : 'ml_alliance_action',
      war ? { alliance_id: id, command, payload: values } : { command, payload: { alliance: id, ...values } })
    setBusy(false)
    setStatus(error?.message ?? 'Operación guardada.')
    if (error) return
    if (command === 'leave') close()
    else { setEditing(false); await load() }
  }

  if (!group) return <p role="status">{status || 'Abriendo alianza…'}</p>
  const Crest = icons[group.crest]
  const canManage = group.owner || group.manager

  return <>
    <section className="panel game-panel">
      <div className="game-top"><div><p className="eyebrow"><Crest size={17} /> ALIANZA</p><h2>{group.name}</h2></div><button onClick={close}>Ver mis alianzas</button></div>
      {group.description && <p>{group.description}</p>}
      <p>Código de guerra: <strong>{group.warCode}</strong></p>
      {group.code && <p>Código privado de invitación: <strong>{group.code}</strong></p>}
      {canManage && <div className="account-actions"><button onClick={() => setEditing(!editing)}>{editing ? 'Cancelar' : 'Editar alianza'}</button>
        <button disabled={busy} onClick={() => void perform('rotate-code')}>Renovar código de invitación</button></div>}
      {editing && <form className="profile-form" onSubmit={event => {
        event.preventDefault()
        void perform('edit',Object.fromEntries(new FormData(event.currentTarget).entries()))
      }}>
        <label>Nombre<input name="name" defaultValue={group.name} minLength={3} maxLength={40} required /></label>
        <label>Escudo<select name="crest" defaultValue={group.crest}><option value="shield">Escudo</option><option value="flame">Llama</option><option value="star">Estrella</option></select></label>
        <label className="profile-span">Descripción<textarea name="description" defaultValue={group.description} maxLength={240} /></label>
        <button className="primary" disabled={busy}>Guardar</button>
      </form>}
      <ul className="social-list">{group.members.map(member => <li key={member.handle}><div><strong>{member.handle}</strong><small>{member.owner ? 'Propietario · ' : member.manager ? 'Administrador · ' : ''}{member.points} pts este mes</small></div>
        {canManage && !member.owner && !member.self && <>
          <button disabled={busy} onClick={() => void perform('kick',{ handle: member.handle })}>Expulsar</button>
          {group.owner && <><button disabled={busy} onClick={() => void perform(member.manager ? 'demote' : 'promote',{ handle: member.handle })}>{member.manager ? 'Quitar administración' : 'Promover'}</button>
            <button disabled={busy} onClick={() => void perform('transfer',{ handle: member.handle })}>Transferir propiedad</button></>}
        </>}
      </li>)}</ul>
      {!group.owner && <button disabled={busy} onClick={() => void perform('leave')}>Salir de la alianza</button>}
      <p role="status">{status}</p>
    </section>
    <section className="panel game-panel">
      <h2>Guerras de alianzas</h2>
      {canManage && <form className="game-form" onSubmit={event => {
        event.preventDefault()
        void perform('propose',Object.fromEntries(new FormData(event.currentTarget).entries()),true)
      }}><label>Código de guerra rival<input name="code" minLength={12} maxLength={12} required /></label>
        <label>Días de duración<input name="duration" type="number" min={1} max={7} defaultValue={1} required /></label>
        <button className="primary" disabled={busy}><Swords size={17} /> Proponer guerra</button>
      </form>}
      {wars.length ? <ul className="social-list">{wars.map(war => <li key={war.id}><div>
        <strong>{war.challenger} · {war.defender}</strong><small>{statuses[war.status]} · {war.duration} días {war.first_day && '· ' + war.first_day}</small>
        <p>{war.challenger_points} – {war.defender_points}{war.mvp ? ' · MVP ' + war.mvp : ''}</p>
      </div>{war.incoming && war.status === 'proposed' && canManage && <>
        <button disabled={busy} onClick={() => void perform('accept',{ war: war.id },true)}>Aceptar</button>
        <button disabled={busy} onClick={() => void perform('decline',{ war: war.id },true)}>Rechazar</button>
      </>}</li>)}</ul> : <p>Aún no hay guerras de esta alianza.</p>}
    </section>
    <section className="panel game-panel">
      <h2>Chat de alianza</h2>
      {messages.length > 0 && <ul className="chat-log">{messages.map(message => <li key={message.id}><strong>{message.handle}</strong><p>{message.body}</p></li>)}</ul>}
      <form className="game-form" onSubmit={event => { event.preventDefault(); if (draft.trim()) void chat(draft) }}>
        <label>Mensaje de alianza<input value={draft} onChange={event => setDraft(event.target.value)} maxLength={1000} required /></label>
        <button className="primary">Enviar</button>
      </form>
    </section>
  </>
}
