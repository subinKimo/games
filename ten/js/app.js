/* Exactly 10 app: what is only this app's. Name and id are temporary; new art comes later. */
window.PR = window.PR || {};
PR.APP = {
  id: 'temp.party.ten', name: 'Exactly 10 (working title)', game: 'ten',
  title: function (A, hint) {
    return A.mid('i_tenbig', 440, 520) + A.mid('t_name10', 1300, 420) + A.mid('t_sub10', 1300, 570) + hint('t_start', 1300, 760);
  }
};
