import { useRef, useState } from 'react';
import { addTodo, carryTodoToNextDay, deleteTodo, updateTodo } from '../../db/repo';
import { formatMinutes } from '../../domain/time';
import type { Todo } from '../../domain/types';
import { useLongPressDrag, type DragPoint } from '../../hooks/useLongPressDrag';
import { Icon } from '../Icon';

export interface TodoDragHandlers {
  onStart: (todo: Todo, p: DragPoint) => void;
  onMove: (p: DragPoint) => void;
  onEnd: (todo: Todo, p: DragPoint, cancelled: boolean) => void;
}

interface Props {
  items: Todo[] | undefined;
  scope: Todo['scope'];
  listKey: string;
  placeholder: string;
  drag?: TodoDragHandlers;
}

export function TodoList({ items, scope, listKey, placeholder, drag }: Props) {
  const [text, setText] = useState('');
  const submit = async () => {
    if (!text.trim()) return;
    await addTodo(scope, listKey, text);
    setText('');
  };
  return (
    <div>
      <ul className="todo-list">
        {items?.map((t) => <TodoRow key={t.id} todo={t} drag={drag} />)}
      </ul>
      {items && items.length === 0 && <p className="muted small todo-empty">아직 할 일이 없어요.</p>}
      <form className="todo-add" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <span className="check" style={{ borderStyle: 'dashed' }} aria-hidden="true" />
        <input className="input" value={text} placeholder={`+ ${placeholder}`} onChange={(e) => setText(e.target.value)} aria-label="할 일 추가" />
        <button className="icon-btn" type="submit" aria-label="추가"><Icon name="plus" size={18} /></button>
      </form>
    </div>
  );
}

function TodoRow({ todo, drag }: { todo: Todo; drag?: TodoDragHandlers }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(todo.title);
  const justDragged = useRef(0);
  const lp = useLongPressDrag({
    enabled: !!drag && !editing,
    onDragStart: (p) => drag?.onStart(todo, p),
    onDragMove: (p) => drag?.onMove(p),
    onDragEnd: (p, c) => { justDragged.current = Date.now(); drag?.onEnd(todo, p, c); },
  });

  const save = async () => {
    setEditing(false);
    const v = draft.trim();
    if (v && v !== todo.title) await updateTodo(todo.id, { title: v });
    else setDraft(todo.title);
  };

  return (
    <li
      ref={lp.ref}
      onPointerDown={lp.onPointerDown}
      className={`todo-item${todo.done ? ' done' : ''}${drag ? ' draggable' : ''}${lp.dragging ? ' dragging-src' : ''}`}
    >
      {drag && <span className="grip" title="길게 눌러 타임라인으로 끌기"><Icon name="grip" size={14} /></span>}
      <button
        className={`check${todo.done ? ' on' : ''}`}
        onClick={() => updateTodo(todo.id, { done: !todo.done })}
        aria-label={todo.done ? '완료 취소' : '완료'}
        aria-pressed={todo.done}
      >
        {todo.done && <Icon name="check" size={12} stroke={3} />}
      </button>
      {editing ? (
        <input
          className="input grow hand"
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={save}
          onKeyDown={(e) => {
            if (e.key === 'Enter') save();
            if (e.key === 'Escape') { setDraft(todo.title); setEditing(false); }
          }}
          aria-label="할 일 고치기"
        />
      ) : (
        <span className="todo-title" onClick={() => Date.now() - justDragged.current > 400 && setEditing(true)}><span>{todo.title}</span></span>
      )}
      {todo.start != null && todo.end != null && <span className="time-badge">{formatMinutes(todo.start)}</span>}
      {todo.scope === 'day' && !todo.done && (
        <button className="icon-btn" onClick={() => carryTodoToNextDay(todo)} aria-label="다음 날로 넘기기" title="다음 날로 넘기기">
          <Icon name="next" size={15} />
        </button>
      )}
      <button className="icon-btn" onClick={() => deleteTodo(todo.id)} aria-label="삭제" title="삭제">
        <Icon name="x" size={15} />
      </button>
    </li>
  );
}
