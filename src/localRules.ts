export const partyRules = {
  tournament: [
    "Each group sends one winner to the final. Replay draws with a new starter.",
    "El ganador de cada grupo pasa a la final. En caso de empate, se repite con otro jugador inicial.",
    "Le gagnant de chaque groupe passe en finale. En cas d’égalité, rejouez en changeant le premier joueur.",
  ],

  triple: [
    "Three players take turns. Connect four in a row, column or diagonal.",
    "Tres jugadores por turnos. Alinea cuatro en horizontal, vertical o diagonal.",
    "Jouez à trois. Alignez quatre signes à l’horizontale, à la verticale ou en diagonale.",
  ],
  corners: [
    "Start in separate corners. Connect four marks horizontally, vertically or diagonally.",
    "Empieza en una esquina distinta. Alinea cuatro marcas en cualquier dirección.",
    "Chacun commence dans un coin. Alignez quatre signes, diagonales comprises.",
  ],
  teams: [
    "Play in order X₁, O₁, X₂, O₂. Partners share a mark. Connect three in any direction.",
    "Orden X₁, O₁, X₂, O₂. Comparte marca con tu pareja y alinea tres en cualquier dirección.",
    "Ordre X₁, O₁, X₂, O₂. Les partenaires partagent un signe. Alignez trois signes dans toute direction.",
  ],
  royale: [
    "Choose a size, then a free ring of that size. Own all three rings in one cell or line up three of the same, increasing or decreasing sizes.",
    "Elige tamaño y coloca un anillo en un hueco libre de ese tamaño. Completa una casilla o alinea tres de tamaño igual, creciente o decreciente, incluso en diagonal.",
    "Choisissez une taille puis un anneau libre de cette taille. Complétez une case ou alignez trois anneaux de même taille ou de tailles croissantes ou décroissantes.",
  ],
  battle: [
    "Spend a line of three to eliminate the next player. Last survivor wins. Every two rounds the striped edge disappears until 3×3 remains. Lose all your marks and you’re out. No survivors means a draw.",
    "Usa una línea de tres para eliminar al siguiente. Gana el último superviviente. Cada dos rondas se borra el borde rayado hasta llegar a 3×3. Sin marcas quedas fuera. Si nadie sobrevive, hay empate.",
    "Dépensez un trio pour éliminer le suivant. Le dernier en jeu gagne. Tous les deux tours, le bord rayé disparaît jusqu’à 3×3. Sans signe, vous êtes éliminé. Sans survivant, il y a égalité.",
  ],
};

export const localRules = {
  ...partyRules,
  custom: [
    "Set the board size and winning line. Add obstacles, gravity or expiring marks, or play for SOS points.",
    "Elige el tamaño y la línea ganadora. Añade obstáculos, gravedad o fichas temporales, o juega a sumar puntos con SOS.",
    "Choisissez la taille et la longueur gagnante. Ajoutez des obstacles, la gravité ou des signes temporaires, ou marquez des points avec SOS.",
  ],
  infinite: [
    "Connect five on an endless board. Pan to explore beyond the visible grid.",
    "Alinea cinco en un tablero infinito. Desplázate para explorar fuera de la vista.",
    "Alignez cinq signes sur une grille infinie. Faites glisser la grille pour explorer.",
  ],
  amoeba: [
    "Connect five or more on a 15×15 board, horizontally, vertically or diagonally.",
    "Alinea cinco o más en un tablero de 15×15, en horizontal, vertical o diagonal.",
    "Alignez au moins cinq signes sur une grille de 15×15, à l’horizontale, à la verticale ou en diagonale.",
  ],
  phantom: [
    "Connect three from memory. Your opponent’s marks disappear three seconds into your turn.",
    "Alinea tres de memoria. Las marcas rivales desaparecen a los tres segundos de empezar tu turno.",
    "Alignez trois signes de mémoire. Les signes adverses disparaissent après trois secondes à votre tour.",
  ],
  sudden: [
    "Choose in secret and reveal together. Matching picks block the square. Connect three to win. Simultaneous wins draw.",
    "Elegid en secreto y revelad a la vez. Coincidir bloquea la casilla. Alinea tres para ganar. Dos victorias simultáneas empatan.",
    "Choisissez en secret et révélez ensemble. Un choix identique bloque la case. Alignez trois signes pour gagner. Deux victoires simultanées donnent un nul.",
  ],
};
