import localFont from 'next/font/local';

const titulo = localFont({
  src: '../../assets/fonts/clicker-script/ClickerScript-Regular.ttf',
  variable: '--font-celestial-editorial',
  weight: '400',
  display: 'swap',
});

/**
 * Fonte padrão do app (tarefa 322): a Imprima só tem o regular; negrito,
 * seminegrito e itálicos vêm da Lyra Texto, derivada dela (mesma licença
 * OFL). Tudo fica numa família só e é servido pelo próprio app, então o
 * texto sai certo mesmo para quem não tem a fonte instalada.
 */
const texto = localFont({
  src: [
    {
      path: '../../assets/fonts/imprima/Imprima-Regular.ttf',
      weight: '400',
      style: 'normal',
    },
    {
      path: '../../assets/fonts/lyra-texto/LyraTexto-Italic.otf',
      weight: '400',
      style: 'italic',
    },
    {
      path: '../../assets/fonts/lyra-texto/LyraTexto-SemiBold.otf',
      weight: '500 600',
      style: 'normal',
    },
    {
      path: '../../assets/fonts/lyra-texto/LyraTexto-SemiBoldItalic.otf',
      weight: '500 600',
      style: 'italic',
    },
    {
      path: '../../assets/fonts/lyra-texto/LyraTexto-Bold.otf',
      weight: '700 900',
      style: 'normal',
    },
    {
      path: '../../assets/fonts/lyra-texto/LyraTexto-BoldItalic.otf',
      weight: '700 900',
      style: 'italic',
    },
  ],
  // Iguala a altura das minúsculas (0,52) à da fonte de reserva (tarefa 249).
  declarations: [{ prop: 'size-adjust', value: '104%' }],
  variable: '--font-imprima',
  display: 'swap',
});

const enfase = localFont({
  src: '../../assets/fonts/varela/varela-latin-400-normal.ttf',
  // Iguala a altura das minúsculas (0,52) à da fonte de reserva (tarefa 249).
  declarations: [{ prop: 'size-adjust', value: '102%' }],
  variable: '--font-varela',
  weight: '400',
  display: 'swap',
});

const enfaseEstendida = localFont({
  src: '../../assets/fonts/varela/varela-latin-ext-400-normal.ttf',
  // Iguala a altura das minúsculas (0,52) à da fonte de reserva (tarefa 249).
  declarations: [{ prop: 'size-adjust', value: '102%' }],
  variable: '--font-varela-estendida',
  weight: '400',
  display: 'swap',
  preload: false,
});

export const fontesCelestiais = [
  titulo.variable,
  texto.variable,
  enfase.variable,
  enfaseEstendida.variable,
].join(' ');
