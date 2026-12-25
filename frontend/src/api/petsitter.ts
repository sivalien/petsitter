interface Credentials {
    login: string;
    password: string;
}

interface Registration extends Credentials {
    first_name: string;
    last_name: string;
    contacts: string;
}

export interface Sitter {
    advert: {
        id: number;
        title: string;
        description: string;
        location: string;
        attendance_in: boolean;
        attendance_out: boolean;
        user: { login: string; first_name: string; last_name: string };
    };
    is_vet: boolean;
}

async function request<T>(path: string, options: RequestInit): Promise<T> {
    const response = await fetch('/api' + path, options);
    if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
            throw new Error('Проверьте логин и пароль или войдите заново.');
        }
        const body = await response.json().catch(() => null);
        throw new Error(body?.message || `Ошибка запроса (${response.status}). Проверьте, запущен ли бэкенд.`);
    }
    return response.json();
}

export function authenticate(user: Credentials | Registration) {
    return request<{ accessToken: string }>('first_name' in user ? '/user/register' : '/user/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(user),
    });
}

export function searchSitters(token: string, location: string, animal: string) {
    const query = new URLSearchParams({ animalTypes: animal, attendanceIn: 'true', attendanceOut: 'true' });
    if (location.trim()) {
        query.set('location', location.trim());
    }
    return request<Sitter[]>('/sitter/filter?' + query, {
        headers: { Authorization: 'Bearer ' + token },
    });
}

export type Animal = 'DOG' | 'CAT' | 'OTHER';

interface SitterRegistration {
    advert: {
        title: string;
        description: string;
        location: string;
        animal_types: Animal[];
        attendance_in: boolean;
        attendance_out: boolean;
    };
    is_vet: boolean;
}

export function getMySitterAdverts(token: string) {
    return request<Sitter[]>('/sitter', { headers: { Authorization: 'Bearer ' + token } });
}

export function publishSitterAdvert(token: string, data: SitterRegistration) {
    return request<Sitter>('/sitter', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
}

export interface CustomerAdvert {
    advert: Sitter['advert'];
    begin_date: string;
    end_date: string;
}

interface Order {
    id: number;
    status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'DONE';
}

export interface CustomerOrder extends Order {
    customer_id: number;
    sitter: Sitter;
}

export interface SitterOrder extends Order {
    customer: CustomerAdvert;
}

export function getCustomerAdverts(token: string) {
    return request<CustomerAdvert[]>('/customer', { headers: { Authorization: 'Bearer ' + token } });
}

export function publishCustomerAdvert(token: string, data: {
    advert: SitterRegistration['advert'];
    begin_date: string;
    end_date: string;
}) {
    return request<CustomerAdvert>('/customer', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
}

export function getCustomerOrders(token: string) {
    return request<CustomerOrder[]>('/order/customer', { headers: { Authorization: 'Bearer ' + token } });
}

export function getSitterOrders(token: string) {
    return request<SitterOrder[]>('/order/sitter', { headers: { Authorization: 'Bearer ' + token } });
}

export function requestSitter(token: string, sitterId: number) {
    return request<Order>('/order/sitter/' + sitterId, {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token },
    });
}
