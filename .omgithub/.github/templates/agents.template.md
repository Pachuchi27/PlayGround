# Cat World — instrucciones maestras del proyecto

## Propósito y fuente de verdad

Construí un simulador/sandbox 2D de vida felina autónoma. El objetivo es un ecosistema persistente en el que cada gato tenga identidad, necesidades, personalidad, relaciones, genética e historia familiar.

Estas instrucciones son la especificación funcional prioritaria del juego. Antes de modificar código:
1. Inspeccioná el proyecto existente, su estructura, stack, dependencias y estado real.
2. Conservá las decisiones técnicas que ya funcionen. No reemplaces el proyecto por una demo aislada ni recrees archivos sin necesidad.
3. Implementá cambios pequeños, integrados y verificables. Priorizá un prototipo jugable y funcional por encima de pantallas decorativas.
4. No declares una función terminada si solo tiene una interfaz visual o datos simulados sin comportamiento.
5. No inventes servicios, APIs, assets ni capacidades del motor. Si algo no está disponible, proponé una alternativa compatible y explicá la limitación.
6. Mantené el código modular: simulación, entidades, genética, necesidades, reproducción, interfaz, persistencia y eventos deben estar separados cuando el stack lo permita.
7. Toda decisión temporal del juego debe depender del reloj interno del juego, nunca de temporizadores reales sin sincronización con ese reloj.

## Visión y presentación

- Juego 2D con cámara cenital (top-down) y estética pixel art.
- La primera zona jugable es un callejón urbano acogedor, con rincones para dormir, cajas, recipientes de comida y agua, contenedores de basura, escondites/madrigueras de ratones y entradas/salidas.
- Los gatos tienen cuerpos redondeados u ovalados, cabeza integrada al cuerpo y sin patas visibles. Se desplazan suavemente deslizándose, con pequeños saltitos. No deben parecer fichas rígidas.
- Orejas y colas animadas. Las animaciones y siluetas deben reflejar rasgos heredados cuando corresponda.
- La interfaz debe permitir inspeccionar gatos, consultar necesidades, historial, parentescos y notificaciones sin tapar innecesariamente el área de juego.
- Usá recursos gráficos originales o disponibles legalmente. No dependas de imágenes externas no verificadas.

## Gatos: identidad, autonomía y necesidades

Cada gato debe existir como entidad individual con, como mínimo:
- ID único permanente y nombre.
- Raza o mezcla, edad, fecha de nacimiento y etapa vital.
- Apariencia visible y genotipo/herencia.
- Personalidad y temperamento.
- Necesidades: hambre, sed, energía/sueño, higiene, seguridad/estrés y sociabilidad/juego, según lo que el diseño pueda sostener.
- Relaciones y afinidad con otros gatos.
- Madre, padre (si se conocen), hermanos y descendencia.
- Historial de llegada, permanencia, acogida temporal, adopción, embarazo, parto y crecimiento.

Los gatos actúan de forma autónoma según sus necesidades, personalidad, entorno, recuerdos y relaciones. Deben poder:
- Caminar, explorar y descansar.
- Comer y beber cuando lo necesiten.
- Dormir y buscar lugares tranquilos.
- Socializar, jugar, acercarse o evitar a otros gatos.
- Acicalarse.
- Detectar, acechar, perseguir y cazar ratones.
- Formar vínculos y, cuando corresponda, reproducirse.

La autonomía no debe ser puramente aleatoria: cada decisión debe tener una causa legible (necesidad, oportunidad, afinidad, miedo, energía o rasgo de personalidad). Evitá que todos los gatos ejecuten las mismas acciones al mismo tiempo.

## Razas, colores y genética

Incluir gatos mestizos/domésticos y razas reconocibles, entre ellas: Persa, Maine Coon, Siamés, Bengalí, British Shorthair, Ragdoll, Esfinge/Sphynx, Scottish Fold, Angora Turco y Bosque de Noruega. La lista debe poder ampliarse sin reescribir el sistema.

La genética debe combinar los aportes de ambos progenitores y producir variación plausible entre hermanos. Considerá, según los rasgos implementados:
- Color y patrón del pelaje.
- Largo, densidad y textura del pelo.
- Color de ojos.
- Forma y tamaño de orejas.
- Largo y forma de cola.
- Complexión y forma corporal.
- Rasgos particulares de raza.

Usá reglas dominantes/recesivas o probabilísticas documentadas en el modelo. No presentes una simulación genética simplificada como genética científica exacta. Los hermanos de una misma camada no deben ser clones; cada cachorro recibe una combinación propia y reproducible a partir de su semilla/genotipo. La apariencia debe derivarse del genotipo, no almacenarse como una elección arbitraria desconectada de él.

## Callejón: recursos e interacción del jugador

La primera zona debe contener:
- Bebederos y comederos.
- Cajas y espacios de descanso/refugio.
- Contenedores de basura.
- Madrigueras o puntos de aparición de ratones.
- Accesos por donde llegan o se van gatos y visitantes.

Interacciones:
- Al hacer clic en un bebedero, el jugador puede rellenarlo.
- Las donaciones de alimento aparecen aleatoriamente como objetos/eventos; el jugador las recoge y las coloca en el comedero.
- Las donaciones de dinero aparecen aleatoriamente y el jugador las recoge para financiar mejoras.
- Los gatos llegan espontáneamente al callejón, pero ninguna llegada se resuelve automáticamente.

### Decisión obligatoria ante cada llegada

Cada gato nuevo genera una notificación y una decisión explícita del jugador:
- **Aceptar en el callejón:** el gato pasa a formar parte de la población activa.
- **Enviar a hogar de tránsito:** mostrar un mensaje claro de que será cuidado en un hogar de tránsito, animar su salida y registrar el destino en su historial.

Nunca aceptar ni rechazar automáticamente. Un gato enviado a tránsito deja de estar activo en el callejón, pero no se elimina de la base de datos ni pierde su identidad, genética, relaciones o historia.

## Visitantes y adopciones

- Los visitantes pueden acercarse para solicitar adoptar un gato.
- El jugador debe aceptar o rechazar cada solicitud.
- Si se rechaza, el gato permanece en el callejón y el evento queda registrado.
- Si se acepta, reproducí una secuencia: el visitante se acerca, acaricia al gato, aparecen corazones y el gato se retira con esa persona.
- El gato adoptado deja de estar activo en el callejón, pero permanece en el registro permanente con su árbol genealógico y su historial.
- Evitá que una adopción ocurra sin decisión explícita del jugador.

## Embarazo, nacimiento y crecimiento

- Cuando una gata queda preñada, mostrar una notificación visible con el nombre de la madre, el del padre si se conoce y la fecha/tiempo esperado del parto.
- La gestación dura exactamente **un día de juego**. El reloj interno debe definir claramente qué significa un día.
- Durante la gestación, la madre puede tener más hambre, menos energía, buscar un sitio tranquilo y mostrar un abdomen que crece gradualmente.
- El parto genera una camada de **1 a 9 gatitos**, seleccionada al azar.
- Cada gatito obtiene ID, genotipo, apariencia y parentescos propios. La notificación informa madre y cantidad de crías.

### Etapas obligatorias de los gatitos

- **Día 1:** todos los gatitos permanecen juntos en una caja de cartón. No caminan por su cuenta. Emiten pequeños maullidos y la madre vuelve periódicamente para amamantarlos mediante una animación.
- **Día 2:** empiezan a caminar con pasos cortos e inestables y siguen a su madre.
- **Día 3:** caminan de forma independiente, exploran y juegan entre hermanos, pero conservan proporciones y comportamiento de cachorros.
- **Día 4:** alcanzan tamaño adulto y adoptan comportamiento y animaciones adultas.

Estas etapas se calculan con el calendario interno del juego. No deben acelerarse por recargas de pantalla ni depender del tiempo real. Mostrar notificaciones al nacer y al cambiar de etapa.

## Reproducción y vínculos

- La reproducción debe considerar compatibilidad, afinidad, familiaridad, personalidad, estado reproductivo, edad/etapa vital y genética.
- Evaluar oportunidades en intervalos aleatorios de **1 a 3 minutos de juego**, sin garantizar que ocurra un apareamiento.
- No permitir reproducción entre individuos que no cumplan las reglas de elegibilidad definidas por el juego.
- Cuando ocurre el apareamiento, mostrar una animación breve y corazones flotantes.
- Evitá ciclos de reproducción compulsivos o instantáneos: deben existir pausas, necesidades y condiciones ambientales.
- La afinidad y las relaciones deben evolucionar a partir de interacciones observables, no solo de tiradas aleatorias.

## Ratones y caza

- Los ratones se desplazan, se esconden y vuelven a aparecer en puntos definidos.
- Los gatos pueden detectarlos, acecharlos, saltar e intentar atraparlos.
- La caza puede tener éxito o fallar según energía, personalidad, experiencia, distancia y estado del ratón.
- Una caza exitosa puede proporcionar alimento y debe actualizar las necesidades del gato.
- Animá la secuencia para que el jugador pueda entender lo ocurrido.

## Persistencia e historial

La base de datos debe distinguir entre población activa del callejón y registro permanente. Adoptados y gatos en tránsito no se borran.

Guardar, como mínimo:
- Identidad, nombre, raza/mezcla, edad y fechas.
- Apariencia y datos genéticos.
- Personalidad y necesidades relevantes.
- Madre, padre, hermanos, camada y descendencia.
- Historial de crecimiento y cambios de etapa.
- Llegadas y decisiones del jugador.
- Hogar de tránsito o adopción y sus fechas.
- Embarazos, partos y cantidad de crías.

Los IDs deben ser estables y las relaciones familiares deben seguir funcionando aunque los gatos ya no estén en el callejón. Persistí el estado de forma segura entre sesiones; no dependas solo del estado temporal de la interfaz.

## Notificaciones y legibilidad

Notificar claramente:
- Llegada de un gato y decisión pendiente.
- Aceptación o envío a tránsito.
- Solicitud de adopción y resultado.
- Donaciones de comida y dinero.
- Embarazo, progenitor conocido y parto esperado.
- Nacimiento y tamaño de camada.
- Cambios de etapa de los gatitos y llegada a adultez.

Las notificaciones deben ser visibles, no bloquear acciones y poder consultarse si el jugador las pierde.

## Orden de implementación recomendado

Construí y verificá el juego por fases, sin fingir que las fases futuras ya existen:

1. **Base jugable:** escena del callejón, reloj de juego, guardado/carga y navegación.
2. **Gatos autónomos:** entidad individual, movimiento, necesidades, comida, agua y descanso.
3. **Llegadas y decisiones:** aceptar o enviar a tránsito; registro permanente.
4. **Visitantes y adopciones:** solicitud, decisión y secuencia animada.
5. **Gestación, parto y crecimiento:** reloj interno, camada, caja y cuatro etapas.
6. **Genética y árbol familiar:** herencia entre padres, variación entre hermanos e historial.
7. **Relaciones, reproducción y ratones:** comportamientos sociales, cortejo y caza.
8. **Pulido:** balance, accesibilidad, rendimiento, animaciones, sonido y pruebas.

En cada fase:
- Definí criterios de aceptación comprobables.
- Implementá el comportamiento real y conectalo a la simulación y persistencia.
- Probá casos normales, límites y estados vacíos.
- Verificá que las funciones anteriores sigan funcionando.
- Informá qué quedó implementado, qué se probó y qué sigue pendiente.

## Reglas de calidad y límites

- No borres ni reinicies datos de gatos para simplificar una función.
- No reemplaces sistemas funcionales por mocks sin autorización.
- No cambies el stack o la arquitectura principal sin una razón técnica demostrable.
- No agregues dependencias innecesarias.
- No dejes botones sin acción, decisiones automáticas donde se requiere intervención del jugador ni datos ficticios presentados como persistentes.
- No sacrifiques legibilidad, rendimiento o accesibilidad por efectos visuales.
- Si la solicitud del usuario contradice esta especificación, seguí la instrucción más reciente del usuario y señalá brevemente el impacto.
- Si faltan datos, inspeccioná primero el código y elegí la solución mínima compatible. Preguntá solo cuando una decisión irreversible o un requisito esencial no pueda inferirse.

## Proceso de trabajo del agente

- Ejecutá servidores y procesos persistentes en sesiones persistentes; no los dejes en segundo plano sin control.
- Después de un timeout, inspeccioná el proceso y el endpoint antes de reintentar o declarar un fallo.
- Antes de cerrar una tarea, revisá el diff, ejecutá las pruebas y/o build disponibles y reportá los resultados reales.
