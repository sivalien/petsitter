import { useId, useState } from 'react';
import { formatDate, parseDate } from '../dates';
import styles from '../screen.module.css';

interface Props {
    label: string;
    name: string;
    min?: string;
    onChange?: (isoDate: string) => void;
}

export function DateField({ label, name, min, onChange }: Props) {
    const id = useId();
    const [text, setText] = useState('');
    const isoDate = parseDate(text);

    function change(value: string) {
        setText(value);
        onChange?.(parseDate(value) ?? '');
    }

    return <div>
        <label htmlFor={id}>{label}</label>
        <div className={styles.dateField}>
            <input id={id} name={name} value={text} placeholder="дд.мм.гггг" required
                onChange={event => change(event.target.value)} />
            <label className={styles.calendar}>
                <span aria-hidden="true">📅</span>
                <input type="date" aria-label={label + ' — выбрать в календаре'} min={min}
                    value={isoDate && (!min || isoDate >= min) ? isoDate : ''} onChange={event => {
                        const value = event.target.value;
                        change(value ? formatDate(value) : '');
                    }} />
            </label>
        </div>
    </div>;
}
