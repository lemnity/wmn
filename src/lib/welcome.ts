/**
 * Приветственный экран (решение заказчика 28.12.2026: «privet — стартовая страница сразу»).
 *
 * Гость, открывший главную, первым видит приветствие: оно лежит прямо на главной поверх неё
 * (WelcomeScreen mode="gate"), поэтому работает и на сервере, и в статичной демо-копии без proxy.
 * «Начать» ведёт на вход, после входа — в кабинет. «Посмотреть без входа» прячет приветствие
 * до конца сеанса (sessionStorage): новый сеанс снова начинается с приветствия.
 * Вошедшей приветствие не показывается. Прямые ссылки (QR на /roddoma и т. п.) его не перехватывают.
 * Отдельный адрес /privet показывает тот же экран (mode="page").
 */
export const WELCOME_STORAGE_KEY = 'mr-welcomed'

/** Атрибут на <html>: приветствие в этом сеансе уже закрыли. */
export const WELCOMED_ATTR = 'data-welcomed'

/** Куда ведёт «Начать»: вход, затем кабинет. */
export const WELCOME_LOGIN_HREF = '/login?next=/kabinet'

/**
 * Встраиваемый скрипт для <head>, до первой отрисовки: если приветствие в этом сеансе закрыли —
 * ставит data-welcomed на <html>, и CSS прячет его без мигания (styles.css, «Приветствие»).
 */
export const WELCOME_SCRIPT = `(function(){try{if(sessionStorage.getItem('${WELCOME_STORAGE_KEY}'))document.documentElement.setAttribute('${WELCOMED_ATTR}','')}catch(e){}})();`
