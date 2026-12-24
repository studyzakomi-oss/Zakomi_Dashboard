/* الجامعة، والمحتوى، والمهام */
import { t } from '../i18n/index.js';
import { add, today } from '../lib/dates.js';
import { pct, weightedAverage } from '../lib/stats.js';
import { all, day, S, ui } from '../state.js';
import { AREA_COLOR, bars, btn, byDue, byNext, dueReviews, h, head, isTask, nf, none, rel, reviewRow, sec, stepper, tag, taskRow, weekSum } from '../ui/parts.js';

export const KINDS = ['chapter', 'hw', 'tp', 'todo'];
export const STAGES = [0, 4, 1, 2, 3];

function subjectScreen(id, subject) {
  const mine = all('tasks').filter(x => x.subj === id);
  return head(h(subject.name), btn('subject', t.study.all, 'data-id=""') + btn('edit', t.study.editSubject, `data-c="subjects" data-id="${h(id)}"`, '')) +
    `<div class="board">${KINDS.map(k => {
      const x = mine.filter(i => (i.kind || 'todo') === k).sort((p, q) => (p.st === 2) - (q.st === 2) || (p.at || 0) - (q.at || 0));
      return `<div><div class="row"><h2 class="grow" style="margin:0">${t.kinds[k]} <span class="dim num">${x.filter(i => i.st === 2).length}/${x.length}</span></h2>${btn('new', t.c.add, `data-c="tasks" data-area="study" data-subj="${h(id)}" data-kind="${k}"`, '')}</div>${x.map(i => `<div class="item"><button class="ck" data-a="taskDone" data-id="${h(i.id)}" aria-pressed="${i.st === 2}" aria-label="${t.task.complete}"></button><button class="t ${i.st === 2 ? 'done' : ''}" data-a="edit" data-c="tasks" data-id="${h(i.id)}">${h(i.title)}${i.due ? `<small>${rel(i.due)}</small>` : ''}</button></div>`).join('') || none(t.c.empty)}</div>`;
    }).join('')}</div>`;
}

export function studyScreen() {
  if (ui.subject && S.subjects[ui.subject]) return subjectScreen(ui.subject, S.subjects[ui.subject]);
  const subjects = all('subjects'), av = weightedAverage(subjects), tasks = all('tasks');
  const work = tasks.filter(isTask).filter(x => x.area === 'study' && x.st !== 2).sort(byDue);
  const row = s => {
    const a = tasks.filter(x => x.subj === s.id), ch = a.filter(x => x.kind === 'chapter'), done = ch.filter(x => x.st === 2).length, open = a.filter(x => isTask(x) && x.st !== 2).length;
    return `<div class="item"><button class="t" data-a="subject" data-id="${h(s.id)}"><b>${h(s.name)}</b><small>${ch.length ? t.study.chapters(done, ch.length) : ''}${open ? t.study.open(open) : t.study.noOpen}</small><div class="meter" style="--c:var(--acc)"><i style="width:${pct(done, ch.length)}%"></i></div></button><b class="num">${s.avg === '' || s.avg == null ? '—' : h(s.avg)}</b></div>`;
  };
  return head(t.nav.study, btn('new', t.study.newSubject, 'data-c="subjects"', 'pri')) + `<div class="cols"><div class="col">${sec(t.study.subjects, subjects.length ? (av != null ? `<p class="big num">${av.toFixed(2)}<span class="dim sm">${t.study.average}</span></p>` : '') + subjects.map(row).join('') : none(t.study.none))}${sec(t.study.lessons, dueReviews('lesson').sort(byNext).map(reviewRow).join('') || none(t.study.noLessons), btn('new', t.c.add, 'data-c="reviews" data-kind="lesson"'))}</div>
<div class="col">${sec(t.study.work, work.map(taskRow).join('') || none(t.study.noWork), btn('new', t.c.add, 'data-c="tasks" data-area="study"'))}${sec(t.study.time, `<div class="card">${stepper(t.today, 'study', day(today()).study, t.study.minutes, 25)}${bars('study')}<p class="dim sm" style="margin-top:8px">${t.study.week(nf(weekSum('study') / 60))}</p></div>`)}</div></div>`;
}

export function contentScreen() {
  const items = all('content');
  return head(t.nav.content, btn('new', t.content.new, 'data-c="content"', 'pri')) + `<div class="board">${STAGES.map((s, q) => {
    const x = items.filter(c => (+c.st || 0) === s).sort((p, r) => (p.date || '9').localeCompare(r.date || '9')), next = STAGES[q + 1];
    return `<div><h2>${t.stages[s]} <span class="dim num">${x.length}</span></h2>${x.map(c => `<div class="kc"><button class="t" data-a="edit" data-c="content" data-id="${h(c.id)}">${h(c.title)}</button><div class="row wrap"><span class="dim sm grow">${h(c.series)} ${c.date ? rel(c.date) : ''}</span>${next != null ? btn('stage', t.stages[next], `data-id="${h(c.id)}" data-v="${next}" aria-label="${t.content.move(t.stages[next])}"`) : ''}</div></div>`).join('') || none(q ? t.c.empty : t.content.first)}</div>`;
  }).join('')}</div>`;
}

const FILTERS = ['study', 'deen', 'health', 'habits', 'content', 'other'];
export function tasksScreen() {
  const every = all('tasks').filter(isTask), f = ui.taskFilter, k = today(), week = add(k, 7);
  const areas = Object.keys(AREA_COLOR).filter(a => FILTERS.includes(a) || every.some(x => x.area === a));
  const list = every.filter(x => f === 'all' || x.area === f), open = list.filter(x => x.st !== 2).sort(byDue);
  const groups = [open.filter(x => x.due && x.due < k), open.filter(x => x.due === k), open.filter(x => x.due > k && x.due <= week), open.filter(x => x.due > week), open.filter(x => !x.due), list.filter(x => x.st === 2).sort((a, b) => (b.doneAt || '').localeCompare(a.doneAt || '')).slice(0, 30)];
  const board = () => `<div class="board">${t.status.map((n, i) => {
    const x = list.filter(q => (q.st || 0) === i).sort(byDue);
    return `<div><h2>${n} <span class="dim num">${x.length}</span></h2>${x.slice(0, 40).map(q => `<div class="kc"><button class="t" data-a="edit" data-c="tasks" data-id="${h(q.id)}">${h(q.title)}</button><div class="row wrap">${tag(q.area)}<span class="dim sm grow">${q.due ? rel(q.due) : ''}</span>${btn('taskStatus', [t.c.start, t.c.done, t.c.redo][i], `data-id="${h(q.id)}" data-v="${(i + 1) % 3}"`, i < 2 ? 'b' : '')}</div></div>`).join('')}</div>`;
  }).join('')}</div>`;
  return head(t.nav.tasks, btn('board', ui.board ? t.task.list : t.task.board) + btn('new', t.home.newTask, `data-c="tasks" ${f !== 'all' ? `data-area="${f}"` : ''}`, 'pri')) +
    `<div class="chips">${['all', ...areas].map(a => `<button data-a="filter" data-id="${a}" class="${f === a ? 'cur' : ''}" aria-pressed="${f === a}">${a === 'all' ? t.c.all : t.areas[a]}</button>`).join('')}</div>` +
    (!list.length ? none(t.task.none) : ui.board ? board() : `<div class="col">${groups.map((x, i) => x.length ? sec(`${t.task.groups[i]} <span class="dim num">${x.length}</span>`, x.map(taskRow).join('')) : '').join('')}</div>`);
}
