/* Bomb app: what is only this app's. Name and id are temporary. */
window.PR = window.PR || {};
PR.APP = {
  id: 'temp.party.bomb', name: 'Bomb Remote (working title)', game: 'bomb',
  title: function (A, hint) {
    return '<div style="position:absolute;left:-1.75rem;top:0">' + A.at('shadow', 330, 880) + A.at('fuse3', 740, 130) + A.at('cap', 615, 215) + A.at('body', 325, 340) +
      A.at('flame', PR.TIPS[3][0] - 125, PR.TIPS[3][1] - 175) + '</div>' +
      A.mid('t_name1', 1370, 370) + A.mid('t_name2', 1370, 590) + A.mid('t_sub1', 1370, 735) + hint('t_start', 1370, 900);
  }
};
