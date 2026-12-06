/* Tipos del chat (chat.ts). */

/* Las dos ardillas que se pueden elegir como avatar */
type Avatar = 'ella' | 'el';

/* Lo que cada quien anuncia de sí mismo */
type Presencia = Omit<MensajeBase, 'sala'>;

/* Presencia tal como la guarda el transporte local, con la última vez que se le vio */
interface PresenciaVista extends Presencia {
  visto: number;
}

/* Lo que viaja en un mensaje del canal (BroadcastChannel) */
interface MensajeBase {
  sala: string;
  id: string;
  nombre: string;
  av: Avatar;
  unido: number;
}

interface MensajeSimple extends MensajeBase {
  tipo: 'hola' | 'aqui' | 'chao' | 'escribe';
}

interface MensajeTexto extends MensajeBase {
  tipo: 'msg';
  texto: string;
  t: number;
}

type MensajeCanal = MensajeSimple | MensajeTexto;

/* Cargas que se envían con enviar('msg' | 'escribe', ...) */
type DatosMsg = Pick<MensajeTexto, 'id' | 'nombre' | 'av' | 'texto' | 't'>;

type DatosEscribe = Pick<MensajeBase, 'id' | 'nombre' | 'av'>;

/* Misma interfaz para el transporte local y el de Supabase */
interface Transporte {
  modo: 'local' | 'supabase';
  conectar(): Promise<void>;
  enviar(tipo: 'msg' | 'escribe', datos?: Partial<DatosMsg>): void;
  salir(): void;
}

/* Lo que el chat le pasa al transporte para que avise de lo que ocurre */
interface Manejo {
  presencia(lista: Presencia[]): void;
  entra(p: Presencia): void;
  sale(p: Presencia): void;
  mensaje(d: DatosMsg): void;
  escribe(d: DatosEscribe): void;
}
