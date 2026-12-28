/**
 * Тема оформления. Решение заказчика 28.12.2026: по умолчанию светлая, сменить — только в настройках профиля
 * («Светлая / Тёмная / Системная»). Выбор хранится в cookie `mr-theme`: light | dark | system (нет cookie = light).
 * На <html> всегда стоит data-theme="light|dark" — его ставит THEME_SCRIPT до отрисовки,
 * поэтому сервер cookie не читает (статичная офлайн-страница «Срочно» остаётся статичной).
 */
export type ThemePref = 'light' | 'dark' | 'system'

export const THEME_COOKIE = 'mr-theme'
export const THEME_COOKIE_MAX_AGE = 60 * 60 * 24 * 365

/** Цвет системной панели браузера/PWA — как фон шапки в каждой теме. */
export const THEME_COLOR = { light: '#E9D7C6', dark: '#31253D' } as const

export function parseThemePref(value: string | null | undefined): ThemePref {
  return value === 'dark' || value === 'system' ? value : 'light'
}

export function resolveTheme(pref: ThemePref, systemDark: boolean): 'light' | 'dark' {
  return pref === 'system' ? (systemDark ? 'dark' : 'light') : pref
}

/**
 * Встраиваемый скрипт для <head>: читает cookie, применяет тему, обновляет theme-color
 * и в режиме «Как в системе» следит за сменой системной темы. Без зависимостей, ES5-совместимый.
 */
export const THEME_SCRIPT = `(function(){try{
var d=document.documentElement,m=window.matchMedia('(prefers-color-scheme: dark)');
var c={light:'${THEME_COLOR.light}',dark:'${THEME_COLOR.dark}'};
function pref(){var r=document.cookie.match(/(?:^|; )${THEME_COOKIE}=(light|dark|system)/);return r?r[1]:'light'}
function apply(){var p=pref(),t=p==='system'?(m.matches?'dark':'light'):p;d.setAttribute('data-theme',t);d.style.colorScheme=t;
var metas=document.querySelectorAll('meta[name="theme-color"]');for(var i=0;i<metas.length;i++){metas[i].removeAttribute('media');metas[i].setAttribute('content',c[t])}}
apply();window.__mrApplyTheme=apply;
if(m.addEventListener){m.addEventListener('change',function(){if(pref()==='system')apply()})}
}catch(e){}})();`
