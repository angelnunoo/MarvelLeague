import { test,expect,type Page } from '@playwright/test'
import { PGlite } from '@electric-sql/pglite'
import { installLocalSchema } from '../tests/local-schema.mjs'
import { existsSync } from 'node:fs'

// Only Auth and transport are fixtures. The application and all room logic run normally.
test('PostgreSQL local: amistad, dos desafíos, reconexión, archivo y bloqueo', async ({browser},info)=>{
  test.skip(!existsSync('.env.local'),'Requiere el frontend configurado')
  test.setTimeout(300000)
  const db=new PGlite()
  const contexts=[]
  const allowed=new Set(['ml_player_summary','ml_admin_access','ml_inbox','ml_friends','ml_find_players',
    'ml_friend_action','ml_challenge','ml_challenges','ml_reply_challenge','ml_room_action','ml_daily_available',
    'ml_guesser_archive','ml_archive_check','ml_daily_archive','ml_profile','ml_join','ml_guesser_daily','ml_daily_mode','ml_daily_mode_answer','ml_quiz_start','ml_quiz_answer','ml_create_room','ml_join_room'])
  const lists=new Set(['ml_friends','ml_find_players','ml_challenges','ml_daily_available'])
  const local=async (name:string, suffix:string)=>{
    const context=await browser.newContext({serviceWorkers:'block',viewport:{width:info.project.name==='mobile'?320:1200,height:800}})
    contexts.push(context)
    const page=await context.newPage()
    page.setDefaultTimeout(10000)
    const id='00000000-0000-4000-8000-00000000000'+suffix
    await db.query("insert into auth.users values ($1,$2,now())",[id,name+'@example.test'])
    const invitation='invite-'+id
    await db.query("insert into marvelleague.invites(token_hash) values(encode(sha256(convert_to($1,'UTF8')),'hex'))",[invitation])
    await context.routeWebSocket(/.*/,()=>{})
    await context.route('https://**/*',async route=>{
      const request=route.request()
      const routine=new URL(request.url()).pathname.split('/').pop()!
      if(!allowed.has(routine)) return route.abort()
      const args=request.postDataJSON() ?? {}
      const keys=Object.keys(args)
      if(keys.some(key=>!/^[a-z_]+$/.test(key))) return route.abort()
      const params=keys.map((key,i)=>key+' => $'+(i+1)).join(',')
      try {
        const data=await db.transaction(async tx=>{
          await tx.exec('set local role authenticated')
          await tx.query("select set_config('request.jwt.claim.sub',$1,true)",[id])
          const call='public.'+routine+'('+params+')'
          const list=lists.has(routine)
          const res=await tx.query(list?'select * from '+call:'select '+call+' as data',Object.values(args))
          return list ? res.rows : (res.rows[0] as {data:unknown}).data
        })
        await route.fulfill({json:data??null})
      } catch(error) {
        const issue=error as {code:string;message:string}
        await route.fulfill({status:400,json:{code:issue.code,message:issue.message}})
      }
    })
    await context.addInitScript(id=>{
      const session={user:{id,email:'guest@example.test'},access_token:'local-fixture',refresh_token:'local-fixture',expires_at:Math.floor(Date.now()/1000)+3600,token_type:'bearer'}
      localStorage.setItem('sb-csjbbcyxvixshzfssprl-auth-token',JSON.stringify(session))
    },id)
    await page.goto('/#cuenta')
    await page.getByLabel('Nombre de usuario').fill(name)
    await page.getByLabel('Código de invitación').fill(invitation)
    await page.getByRole('button',{name:'Activar invitación'}).click()
    await expect(page.getByText(/Invitación aceptada/)).toBeVisible()
    await page.goto('/#amigos')
    await expect(page.getByRole('heading',{name:'Buscar jugadores'})).toBeVisible()
    return page
  }
  const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true})
  try {
    await installLocalSchema(db)
    await db.exec("select marvelleague.prepare_guesser(date '2020-01-01'); select marvelleague.prepare_guesser(marvelleague.madrid_day(now())); select marvelleague.prepare_quiz(date '2020-01-01'); select marvelleague.prepare_quiz(marvelleague.madrid_day(now())); select marvelleague.prepare_modes(marvelleague.madrid_day(now()))")
    console.log('Esquema de pruebas instalado')
    const a=await local('Alfa','1')
    const b=await local('Beta','2')
    const c=await local('Gamma','3')
    console.log('Tres navegadores preparados')
    await a.getByLabel('Nombre de usuario').fill('Beta')
    await button(a,'Buscar').click()
    await button(a,'Enviar solicitud').click()
    await expect(a.getByText('Solicitud enviada')).toBeVisible()
    await b.reload()
    await button(b,'Aceptar').click()
    await expect(button(b,'Desafiar')).toBeVisible()
    for(const asyncMode of [false,true]){
      console.log('Desafío',asyncMode ? 'asíncrono' : 'directo')
      await a.goto('/#amigos')
      await a.reload()
      await button(a,'Desafiar').click()
      await a.getByRole('button',{name:asyncMode?/Asíncrono/:/Directo/}).click()
      await expect(a.getByText(/Desafío enviado/)).toBeVisible()
      await b.goto('/#amigos')
      await b.reload()
      await button(b,'Aceptar').click()
      await expect(b.locator('.versus li')).toHaveCount(2)
      await a.reload()
      await a.getByRole('link',{name:'Entrar',exact:true}).click()
      await c.goto(b.url())
      await expect(c.getByText('Sala no disponible.')).toBeVisible()
      if(!asyncMode){
        await button(a,'Estoy preparado').click()
        await expect(button(a,'Retirar preparado')).toBeVisible()
        await b.reload()
        await button(b,'Estoy preparado').click()
        await button(b,'Iniciar partida').click()
      }
      for(let i=0;i<5;i++){
        console.log('Ronda',i+1)
        await expect(b.locator('.choices button').first()).toBeVisible()
        await a.reload()
        await expect(a.locator('.game-panel h3')).toHaveText(await b.locator('.game-panel h3').innerText())
        await a.locator('.choices button').first().click()
        await expect(a.getByText(/Esperando a los demás/)).toBeVisible()
        if(asyncMode) await expect(a.getByText('Marcador oculto')).toHaveCount(2)
        await b.locator('.choices button').first().click()
        if(i<4) await expect(b.getByText('RONDA '+(i+2)+' / 5')).toBeVisible()
      }
      await expect(button(b,'Revancha')).toBeVisible()
      await a.reload()
      await expect(a.getByText('5 intentos')).toHaveCount(2)
    }
    for (const mode of ['last-standing','boss-battle']) {
      console.log(mode)
      await button(b,'Cerrar sala').click()
      await c.goto('/#juego/'+mode)
      if (mode==='boss-battle') {
        await button(c,'Cerrar sala').click()
        await c.goto('/#juego/'+mode)
      }
      await button(c,'Crear sala').click()
      const code=await c.locator('.game-top button').innerText()
      await b.goto('/#salas')
      await b.getByLabel('Código de sala').fill(code.trim())
      await button(b,'Unirme').click()
      await button(b,'Estoy preparado').click()
      await expect(button(b,'Retirar preparado')).toBeVisible()
      await c.reload()
      await button(c,'Estoy preparado').click()
      await button(c,'Iniciar partida').click()
      for(let i=0;i<5;i++){
        await expect(c.locator('.choices button').first()).toBeVisible()
        await b.reload()
        await b.locator('.choices button').first().click()
        await expect(b.getByText(/Esperando a los demás/)).toBeVisible()
        await c.locator('.choices button').first().click()
        await expect(c.getByText('RONDA '+(i+1)+' / 5')).toHaveCount(0)
        if(await button(c,'Revancha').isVisible()) break
      }
      await expect(button(c,'Revancha')).toBeVisible()
      await b.reload()
      await expect(button(b,'Cerrar sala')).toBeVisible()
    }
    console.log('Archivo')
    await a.goto('/#diario')
    const modeSelect=a.getByRole('combobox',{name:'Minijuego'})
    await expect(modeSelect.locator('option')).toHaveCount(15)
    const modes=await modeSelect.locator('option').evaluateAll(items=>items.map(item=>(item as HTMLOptionElement).value))
    for(const mode of modes){
      console.log('Diario',mode)
      await modeSelect.selectOption(mode)
      await button(a,'Abrir desafío').click()
      if(mode==='guesser'){
        await a.getByRole('button',{name:/Usar pista/}).click()
        await expect(a.locator('.game-hints li')).toHaveCount(1)
        for(let i=0;i<17;i++){
          const value=await a.locator('#daily-guess-options option').first().getAttribute('value')
          await a.getByLabel('Personaje o alias').fill(value!)
          await button(a,'Comparar').click()
          await expect(a.locator('.comparison tbody tr')).toHaveCount(i+1)
          if(await a.getByText('Guesser completado').isVisible()) break
        }
        await expect(a.getByText('Guesser completado')).toBeVisible()
      } else {
        const result=a.getByRole('heading',{name:/Diario completado/})
        for(let i=0;i<23;i++){
          await a.locator('.choices button').first().click()
          await expect(a.getByText('PREGUNTA '+(i+1)+' /',{exact:false})).toHaveCount(0)
          if(await result.isVisible()) break
        }
        await expect(result).toBeVisible()
      }
    }
    await a.reload()
    await button(a,'Abrir desafío').click()
    await expect(a.getByRole('heading',{name:/Diario completado/})).toBeVisible()
    await button(a,'Archivo').click()
    await a.getByRole('combobox',{name:'Minijuego'}).selectOption('guesser')
    await a.getByLabel('Fecha').fill('2020-01-01')
    await button(a,'Buscar fecha').click()
    await expect(a.getByRole('heading',{name:'Personaje del archivo'})).toBeVisible()
    await expect(button(a,'Usar pista')).toBeInViewport()
    await button(a,'Usar pista').click()
    await expect(a.locator('.game-hints li')).toHaveCount(1)
    await a.getByLabel('Personaje o alias').fill('Viuda Negra')
    await button(a,'Comparar').click()
    await expect(a.locator('.comparison tbody tr')).toHaveCount(1)
    await a.goto('/#amigos')
    await button(a,'Bloquear').click()
    await expect(button(a,'Desbloquear')).toBeVisible()
    await expect(button(a,'Desafiar')).toHaveCount(0)
  } finally {
    for(const context of contexts) await context.close()
    await db.close()
  }
})
