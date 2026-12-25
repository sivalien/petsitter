import { useEffect, useState, type FormEvent } from 'react';
import {
    getCustomerAdverts, getCustomerOrders, publishCustomerAdvert, requestSitter,
    type Animal, type CustomerAdvert, type Sitter,
} from '../api/petsitter';
import { DateField } from './DateField';
import { formatDate, parseDate } from '../dates';
import styles from '../screen.module.css';

interface Props {
    token: string;
    sitter: Sitter;
    animal: Animal;
    onBack: () => void;
    onOrders: () => void;
}

export function OrderForm({ token, sitter, animal, onBack, onOrders }: Props) {
    const [activeAdvert, setActiveAdvert] = useState<CustomerAdvert | null>(null);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [alreadySent, setAlreadySent] = useState(false);
    const [error, setError] = useState('');
    const [begin, setBegin] = useState('');

    useEffect(() => {
        let active = true;
        Promise.all([getCustomerAdverts(token), getCustomerOrders(token)]).then(([adverts, orders]) => {
            if (active) {
                const advert = adverts[0] ?? null;
                setActiveAdvert(advert);
                setAlreadySent(orders.some(order =>
                    order.customer_id === advert?.advert.id && order.sitter.advert.id === sitter.advert.id));
                setLoading(false);
            }
        }).catch(() => {
            if (active) {
                setError('Не удалось загрузить ваши объявления. Вернитесь к поиску и попробуйте ещё раз.');
            }
        });
        return () => { active = false; };
    }, [token, sitter.advert.id]);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);
        const text = (name: string) => String(fields.get(name) ?? '').trim();
        let advert = activeAdvert;
        setBusy(true);
        setError('');
        try {
            if (!advert) {
                const title = text('title');
                const location = text('location');
                const description = text('description');
                if (!title || !location || !description) {
                    setError('Заполните заголовок, город и описание.');
                    return;
                }
                const beginDate = parseDate(text('begin'));
                const endDate = parseDate(text('end'));
                if (!beginDate || !endDate) {
                    setError('Введите существующие даты в формате дд.мм.гггг.');
                    return;
                }
                if (endDate < beginDate) {
                    setError('Последний день должен совпадать с первым или быть позже.');
                    return;
                }
                const place = text('place');
                advert = await publishCustomerAdvert(token, {
                    advert: {
                        title, location, description, animal_types: [animal],
                        attendance_in: place === 'in' || place === 'both',
                        attendance_out: place === 'out' || place === 'both',
                    },
                    begin_date: beginDate,
                    end_date: endDate,
                });
                setActiveAdvert(advert);
            }
            await requestSitter(token, sitter.advert.id);
            onOrders();
        } catch (reason) {
            // Бэкенд сохраняет заявку до отправки почтового уведомления.
            if (advert) {
                const advertId = advert.advert.id;
                const orders = await getCustomerOrders(token).catch(() => []);
                if (orders.some(order => order.customer_id === advertId && order.sitter.advert.id === sitter.advert.id)) {
                    onOrders();
                    return;
                }
            }
            setError(reason instanceof Error ? reason.message : 'Не удалось отправить заявку.');
        } finally {
            setBusy(false);
        }
    }

    return <section className={styles.card}>
        <button className={styles.link} onClick={onBack} disabled={busy}>← К результатам поиска</button>
        <h2>Заявка ситтеру</h2>
        <h3>{sitter.advert.title}</h3>
        <p>{sitter.advert.user.first_name} {sitter.advert.user.last_name} · {sitter.advert.location}</p>
        {error && <p role="alert">{error}</p>}
        {loading && !error && <p role="status">Загружаем ваше объявление…</p>}
        {alreadySent && <>
            <p>Для этих объявлений уже есть заявка.</p>
            <button className={styles.action} onClick={onOrders}>Посмотреть заявки</button>
        </>}
        {!loading && !alreadySent && <form onSubmit={submit}>
            {activeAdvert ? <div>
                <h3>Ваше объявление</h3>
                <p>{activeAdvert.advert.title} · {formatDate(activeAdvert.begin_date)} — {formatDate(activeAdvert.end_date)}</p>
            </div> : <>
                <p>Для первой заявки нужно объявление заказчика. Заполните его один раз — оно будет опубликовано и приложено к заявке.</p>
                <label>Заголовок объявления<input name="title" maxLength={255} required /></label>
                <label>Город<input name="location" defaultValue={sitter.advert.location} maxLength={255} required /></label>
                <label>О питомце и нужном уходе<textarea name="description" rows={3} required /></label>
                <DateField label="Первый день" name="begin" onChange={setBegin} />
                <DateField label="Последний день" name="end" min={begin} />
                <label>Где нужен уход?
                    <select name="place" required>
                        {sitter.advert.attendance_in && <option value="in">У ситтера</option>}
                        {sitter.advert.attendance_out && <option value="out">У владельца</option>}
                        {sitter.advert.attendance_in && sitter.advert.attendance_out &&
                            <option value="both">Оба варианта</option>}
                    </select>
                </label>
            </>}
            <button disabled={busy}>{busy ? 'Отправляем…' : activeAdvert ? 'Отправить заявку' : 'Опубликовать и отправить заявку'}</button>
        </form>}
    </section>;
}
