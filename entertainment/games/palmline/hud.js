import { X, Z, district, street, home, distance, route, sites, fires, diveLine, atlas, islands, stations, bayRoad } from './plan.js'
import { nearby, interaction } from './game.js'
import { models } from './traffic.js'
import { loop, coast } from './bay.js'
import { north,south,highway,highwayBends,bendPoint } from './region.js'
import {rental} from './marina.js'
import {homeBays,parkingSurfaces} from './parking.js'

export const $ = sel => document.querySelector(sel)
const stars = $('#stars')
stars.innerHTML = '<svg viewBox="0 0 24 24"><path d="m12 2 3 6.4 7 1-5 5 .99 7L12 18l-6.1 3.4 1.1-7-5-5 7-1z"/></svg>'.repeat(5)
const terrainCache=new WeakMap()
function terrainFor(plan) {
  if(terrainCache.has(plan))return terrainCache.get(plan)
  const image=document.createElement('canvas'),height=south-north+90
  image.width=1800;image.height=height*2
  const c=image.getContext('2d');c.scale(2,2);c.translate(640,-north+45)
  c.fillStyle = '#144b60'; c.fillRect(-2200, -2200, 4400, 4400)
  function outline() {
    c.beginPath()
    c.moveTo(coast[0].x,coast[0].z)
    for (const v of coast) c.lineTo(v.x,v.z)
    c.closePath()
  }
  for (const size of [29,13,5]) {
    c.strokeStyle = '#4bd2c72d'
    c.lineWidth = size
    outline()
    c.stroke()
    for (const i of islands) {
      c.beginPath()
      c.roundRect(i.x-47,i.z-85,94,170,12)
      c.stroke()
    }
    c.strokeRect(-192,north-12,399,south-north+24)
  }
  outline()
  c.fillStyle = '#2d554d'
  c.fill()
  c.fillStyle = '#252934'; c.fillRect(-193, north-12, 401, south-north+24)
  c.fillStyle = '#73665a'; c.fillRect(191, north-7, 16, south-north+14)
  for (const island of islands) {
    c.fillStyle = '#2d554d'
    c.beginPath(); c.roundRect(island.x-47,island.z-85,94,170,12); c.fill()
  }
  for (const b of plan.blocks) if (b.garden || b.villas) {
    c.fillStyle = '#2d554d'
    c.fillRect(b.x - 27, b.z - 27, 54, 54)
  }
  c.fillStyle = '#40464d'
  c.fillRect(-456,99,56,12)
  for (const x of [-440,-416]) c.fillRect(x-4,136,8,17)
  for (const b of plan.buildings) c.fillRect(b.x - b.w / 2, b.z - b.d / 2, b.w, b.d)
  c.fillStyle='#707780'
  for(const p of parkingSurfaces)c.fillRect(p.x-p.w/2,p.z-p.d/2,p.w,p.d)
  c.strokeStyle='#d2c393';c.lineWidth=.2
  for(const p of homeBays)c.strokeRect(p.x-p.width/2,p.z-p.depth/2,p.width,p.depth)
  for (const [color, width] of [['#171c25', 12], ['#989d9f', 9.5], ['#707780', 7.6]]) {
    c.strokeStyle = color; c.lineWidth = width
    c.beginPath()
    for (const z of Z) { c.moveTo(-185, z); c.lineTo(185, z) }
    for (const x of X) { c.moveTo(x, north-5); c.lineTo(x, south+5) }
    for (const i of islands) { c.moveTo(-180,i.bridge); c.lineTo(-416,i.bridge) }
    c.moveTo(bayRoad,-206); c.lineTo(bayRoad,170)
    c.moveTo(-476,-18); c.lineTo(-380,-18)
    c.moveTo(loop[0].x,loop[0].z)
    for (const q of loop) c.lineTo(q.x,q.z)
    c.closePath()
    c.stroke()
  }
  for(const [color,width] of [['#101c2b',36],['#929b9c',30],['#66747e',26]]) {
    c.beginPath();c.lineWidth=width;c.strokeStyle=color
    c.moveTo(-180,highway.north)
    for(let i=16;i>=0;i--){const p=bendPoint(highwayBends[0],i/16);c.lineTo(p.x,p.z)}
    for(let i=0;i<=16;i++){const p=bendPoint(highwayBends[1],i/16);c.lineTo(p.x,p.z)}
    c.lineTo(-180,highway.south)
    c.moveTo(highway.x,-18);c.lineTo(-476,-18)
    c.stroke()
  }
  c.strokeStyle='#edc66f';c.lineWidth=1.5
  c.beginPath()
  for(let i=16;i>=0;i--){const p=bendPoint(highwayBends[0],i/16);if(i===16)c.moveTo(p.x,p.z);else c.lineTo(p.x,p.z)}
  for(let i=0;i<=16;i++){const p=bendPoint(highwayBends[1],i/16);c.lineTo(p.x,p.z)}
  c.stroke()
  terrainCache.set(plan,image);return image
}
export function map(s, large = false) {
  const el = $(large ? '#atlas canvas' : '#map')
  const c = el.getContext('2d'), w = el.width, h = el.height
  const p = s.player, scale = large ? s.mapScale||atlas.scale : s.car ? 2.16 : 3.42
  const centered=large&&scale<=atlas.scale
  const dx = centered ? atlas.x : p.x, dz = centered ? atlas.z : p.z
  c.fillStyle = '#144b60'; c.fillRect(0, 0, w, h)
  c.save()
  c.translate(w / 2, h / 2)
  c.scale(scale, scale)
  if (!large) c.rotate(-p.yaw)
  c.translate(-dx, -dz)
  c.fillStyle='#144b60';c.fillRect(-2200,-2200,4400,4400)
  c.drawImage(terrainFor(s.plan),-640,north-45,900,south-north+90)
  if (s.target) {
    c.strokeStyle = '#ffc054'; c.lineWidth = 3.76
    c.beginPath(); c.moveTo(p.x, p.z)
    for (const q of route(p, s.target)) c.lineTo(q.x, q.z)
    c.stroke()
  }
  const viewRadius=Math.hypot(w,h)/(2*scale)+20
  function icon(q, color, symbol, r) {
    if(!large&&Math.hypot(q.x-p.x,q.z-p.z)>viewRadius)return
    c.save()
    c.translate(q.x, q.z)
    if (!large) c.rotate(p.yaw)
    c.fillStyle = color; c.strokeStyle = '#0c1724'; c.lineWidth = 3 / scale
    c.beginPath(); c.arc(0, 0, r / scale, 0, 7); c.fill(); c.stroke()
    if (symbol) {
      c.fillStyle = '#122136'; c.textAlign = 'center'; c.textBaseline = 'middle'
      c.font = '900 ' + Math.round(r * 1.55 / scale) + 'px Arial'
      c.fillText(symbol, 0, .5)
    }
    c.restore()
  }
  if (large) for (const i of [...islands,{x:-428,z:-107,name:'Mirage Isle'}]) {
    c.font = 'bold 16px Arial'; c.textAlign = 'center'
    c.lineWidth = 5; c.strokeStyle = '#173543'
    c.strokeText(i.name, i.x, i.z-92)
    c.fillStyle = '#b0eddf'; c.fillText(i.name, i.x, i.z-92)
  }
  if (large || distance(home, p) > 8) icon(home, '#71e5bd', 'H', 15)
  for (const f of stations) icon(f,'#55e1f0','G',16)
  if(!large||scale>.6)icon({x:0,z:17},'#8ce4ca','P',13)
  icon(rental,'#79f2f0','J',14)
  for(const b of s.plan.businesses) {
    icon(b.door,b.color,b.symbol,large&&scale<.6?8:16)
    if(large&&scale>.65) {
      c.font='bold '+15/scale+'px Arial';c.textAlign='center';c.fillStyle='#ffe5b8'
      c.fillText(b.name,b.x,b.z-10/scale)
    }
  }
  for (const h of s.plan.houses) if (!s.collected.has(h.id)) icon(h.door, '#f4c694','',large ? 4 : 7)
  for (const f of fires) icon(f, '#ff7546', '', 7)
  for (const place of sites) {
    icon(place, '#ffbb49', '$', 13)
    if (large && scale>.65) {
      c.font = 'bold 15px Arial'; c.textAlign = place.x > 140 ? 'right' : place.x === -180 ? 'left' : 'center'
      c.lineWidth = 4; c.strokeStyle = '#161c27'
      c.strokeText(place.name, place.x, place.z - 14)
      c.fillStyle = 'white'; c.fillText(place.name, place.x, place.z - 14)
    }
  }
  for (const car of s.cars) if (car !== s.car && !car.driver) {
    const own = car.owned && (large || distance(p, car) > 6)
    if (!own && large) continue
    const exotic = own && models[car.type].exotic
    icon(car, own ? '#ffba35' : '#c9cbd1', exotic ? 'S' : '', exotic ? 14 : own ? 10 : 4.6)
  }
  for (const cop of s.police) icon(cop, s.time % .4 < .2 ? '#ff4542' : '#509eff', '', 12)
  for (const cop of s.patrols) {
    if (cop.officer) icon(cop.officer, '#ff705c', '', 8)
    if (!cop.responding && !cop.disabled) icon(cop, '#719dff', '', 7)
  }
  if(s.aircraft.active)icon(s.aircraft,'#8edaff','H',13)
  for(const friend of s.remotePlayers||[])icon(friend,'#84f7e1','',10)
  if (s.target) icon(s.target, '#ffba35', '•', 16)
  c.translate(p.x, p.z)
  c.rotate(p.yaw)
  c.scale(1 / scale, 1 / scale)
  c.lineWidth = 4; c.strokeStyle = '#10131b'; c.fillStyle = 'white'
  c.beginPath(); c.moveTo(0, -21); c.lineTo(15, 16); c.lineTo(0, 10); c.lineTo(-15, 16); c.closePath(); c.stroke(); c.fill()
  c.restore()
  if (!large) {
    const x = w / 2 - Math.sin(p.yaw) * 167, y = h / 2 - Math.cos(p.yaw) * 167
    c.fillStyle = '#101721'; c.beginPath(); c.arc(x, y, 21, 0, 7); c.fill()
    c.font = '900 25px Arial'; c.fillStyle = 'white'; c.textAlign = 'center'; c.fillText('N', x, y + 9)
  }
}
let last = '', mode = null
const text = (sel, value) => { if ($(sel).textContent !== value) $(sel).textContent = value }
export function hud(s, point) {
  const car = s.car, p = s.player, dead = !!s.ending
  $('#sleep-curtain').hidden=!s.sleeping
  $('#sleep-curtain').style.opacity=String(Math.min(1,(2.4-s.sleeping)/.4,s.sleeping/.5))
  $('#light').classList.toggle('active',s.night)
  $('#hud').hidden = dead
  $('#ending').hidden = !dead
  $('#view').style.filter = dead ? 'grayscale(1) contrast(1.22)' : ''
  $('#vignette').style.boxShadow = s.hurt && !dead ? 'inset 0 0 90px rgba(250,21,9,' + s.hurt + ')' : ''
  if (dead) {
    text('#ending strong', s.ending)
    text('#ending small', (s.cause ? s.cause + '  ·  Hospital fee' : 'Fine') + '  $' + s.fee + '  /  Returning home')
    return
  }
  map(s)
  text('#equipment', !car?(s.pistol?'PISTOL  '+s.ammo+' rounds':'')+(s.armor?'  ·  Armor '+Math.ceil(s.armor):''):'')
  $('#health b').style.width = s.health + '%'
  $('#health b').style.background = s.health > 32 ? '#67dfa6' : '#ff624a'
  text('#cash', '$' + s.cash.toLocaleString('en-US'))
  text('#street', street(p))
  const hour=Math.floor(s.clock),minute=Math.floor((s.clock-hour)*60)
  text('#district', district(p) + '  ·  ' + (hour%12||12)+':'+String(minute).padStart(2,'0')+(hour>=12?' PM':' AM'))
  const air = s.swimming && (s.diving || s.air < 100)
  text('#message', air ? (s.air < 25 && s.diving ? 'Surface now  ·  ' : '') + 'Air  ' + Math.ceil(s.air) + '%' : s.messageTime > 0 ? s.message : '')
  $('#message').classList.toggle('warning', air && s.air < 25)
  $('#onfoot').hidden = !!(car || s.takeover || s.swimming)
  $('#reticle').hidden = !!(car || s.takeover || !(s.pistol || s.swing))
  $('#reticle').classList.toggle('hit', s.hitMarker > 0)
  $('#hitDirection').hidden = !s.hurt || s.hitAngle === null
  $('#hitDirection').style.transform = 'rotate(' + (s.hitAngle || 0) + 'rad)'
  text('#mode span', s.pistol ? 'Fists' : 'Pistol')
  text('#run span', s.runMode ? 'Walk' : 'Run')
  $('#run').setAttribute('aria-pressed', String(s.runMode))
  $('#jump').disabled=!!(s.jumpHeight||s.landing||s.stumble)
  text('#strike span', s.pistol ? 'Fire' : 'Punch')
  stars.classList.toggle('search', s.escape > 0)
  stars.setAttribute('aria-label', s.stars + ' of 5 wanted stars')
  for (let i = 0; i < 5; i++) stars.children[i].classList.toggle('on', i < s.stars)
  text('#pursuit', !s.stars ? '' : s.hold > .1 ? 'Arrest  ' + Math.round(s.hold * 100 / 2.6) + '%' :
    s.escape > 0 ? 'Searching  ' + Math.ceil(7 + s.stars - s.escape) + 's' :
    s.police.some(c => c.officer?.aim) ? 'Under fire' : s.aircraft.spotted?'Helicopter tracking':s.bankAlert?'SWAT responding':'In pursuit')
  $('#waypoint').hidden = !point || !!s.takeover
  if (point) {
    $('#waypoint').style.left = point.x + '%'
    $('#waypoint').style.top = point.y + '%'
    text('#waypoint span', (s.target ? s.target.name + ' · ' : '') + Math.round(distance(p, s.target || s.own)) + ' m')
  }
  const locked = document.pointerLockElement === $('#view')
  const current = (car ? 'car' : s.swimming ? 'swim' : 'foot') + (locked ? '-mouse' : '')
  if (mode !== current) {
    mode = current
    const list = car ? [['WASD', 'Drive'], ['Space', 'Brake / drift'], ['V', 'View'], ['E', 'Exit'], ['M', 'Map']]
      : [['WASD', s.swimming ? 'Swim' : 'Walk'], [locked ? 'Mouse' : 'Click', locked ? 'Look' : 'Mouse look'], ['Shift', s.swimming ? 'Fast' : 'Run'], ['M', 'Map']]
    $('#hints').innerHTML = list.map(([key, action]) => '<span><kbd>' + key + '</kbd>' + action + '</span>').join('')
    for (const id of ['#reverse', '#brake']) $(id).hidden = !car
    $('#throttle').hidden = !car && !s.swimming
    $('#throttle').dataset.key = car ? 'KeyW' : 'ShiftLeft'
    text('#throttle', car ? 'Gas' : 'Fast')
    $('#speed').hidden = !car
  }
  if (car) {
    const damaged = car.dents ? Object.keys(car.dents).join(' + ') + ' damage' : ''
    const engine=car.flooded?'Engine flooded / E to escape':car.engine===0?'Engine stalled':car.engine<75?'Engine damaged':''
    text('#condition', Math.abs(car.slip) > .14 ? 'Drift' : [damaged,engine].filter(Boolean).join(' / '))
    text('#fuel', 'Fuel  ' + Math.ceil(car.fuel) + '%'+(car.engine<100?' / Engine '+Math.ceil(car.engine)+'%':''))
    text('#speed b', String(Math.round(Math.abs(car.speed) * 2.237)).padStart(2, '0'))
    text('#model', (car.speed < -.1 ? 'R  ·  ' : '') + models[car.type].name)
    $('#speed i').style.setProperty('--speed', Math.abs(car.speed) / models[car.type].top * 100 + '%')
  }
  const option = interaction(s)
  const next = !option && !car && !s.takeover && !s.swimming && nearby(s)
  const swim = s.diving ? 'Surface' : 'Dive'
  const action = option ? option.label : s.swimming && p.x >= diveLine ? swim : next ? (next.driver ? 'Pull driver out' : next.owned ? 'Drive' : 'Steal') + '  ·  ' + models[next.type].name : ''
  if (last !== action) {
    $('#action').innerHTML = action ? '<kbd>E</kbd>' + action : ''
    last = action
  }
  text('#interact', option ? option.button : s.swimming ? swim : car ? 'Exit' : next?.driver ? 'Take' : next && !next.owned ? 'Steal' : 'Enter')
}
