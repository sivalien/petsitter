import { useEffect, useState } from 'react';
import { getCustomerOrders, getSitterOrders, type CustomerOrder } from '../api/petsitter';
import { formatDate } from '../dates';
import styles from '../screen.module.css';

const statusText = {
    PENDING: 'Ожидает ответа',
    ACCEPTED: 'Принята',
    REJECTED: 'Отклонена',
    DONE: 'Завершена',
} satisfies Record<CustomerOrder['status'], string>;

async function loadOrders(token: string, sitter: boolean) {
    if (sitter) {
        const orders = await getSitterOrders(token);
        return orders.map(({ id, status, customer }) => ({
            id, status, advert: customer.advert, dates: formatDate(customer.begin_date) + ' — ' + formatDate(customer.end_date),
        }));
    }
    const orders = await getCustomerOrders(token);
    return orders.map(({ id, status, sitter }) => ({ id, status, advert: sitter.advert, dates: '' }));
}

export function Orders({ token, sitter }: { token: string; sitter: boolean }) {
    const [items, setItems] = useState<Awaited<ReturnType<typeof loadOrders>>>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [revision, setRevision] = useState(0);

    useEffect(() => {
        let active = true;
        setLoading(true);
        setError('');
        loadOrders(token, sitter).then(orders => {
            if (active) {
                setItems(orders);
            }
        }).catch(reason => {
            if (active) {
                setError(reason instanceof Error ? reason.message : 'Не удалось загрузить заявки.');
            }
        }).finally(() => {
            if (active) {
                setLoading(false);
            }
        });
        return () => { active = false; };
    }, [token, sitter, revision]);

    return <section className={styles.card}>
        <div className={styles.sectionHeader}>
            <h2>{sitter ? 'Заявки на мои услуги' : 'Мои заявки к ситтерам'}</h2>
            <button className={styles.link} disabled={loading} onClick={() => setRevision(revision + 1)}>Обновить</button>
        </div>
        {loading && <p role="status">Загружаем заявки…</p>}
        {error && <p role="alert">{error}</p>}
        {!loading && !error && <>
            {!items.length && <p>{sitter ? 'Запросов на ваши услуги пока нет.' : 'У вас пока нет заявок к ситтерам.'}</p>}
            {items.map(({ id, status, advert, dates }) => <article key={id}>
                <small>Заявка №{id} · {statusText[status]}</small>
                <h3>{advert.title}</h3>
                <p>{advert.user.first_name} {advert.user.last_name} · {advert.location}</p>
                {dates && <p>{dates}</p>}
                {advert.description !== advert.title && <p>{advert.description}</p>}
            </article>)}
        </>}
    </section>;
}
