import { useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { EMPLOYEE_TABLE, type Employee, type EmployeeFormValues } from '@/types/employee'
import { decryptPhone, encryptPhone, isEncrypted } from '@/utils/crypto'
import { notifyTransaction } from '@/utils/notify'
import { supabaseRest } from '@/utils/supabaseRest'

const PUBLIC_COLUMNS = 'id,f_name,m_name,l_name,ext_name'

const sortByFirstName = (list: Employee[]) => [...list].sort((a, b) => a.f_name.localeCompare(b.f_name))

const publicFields = (v: EmployeeFormValues) => ({ f_name: v.f_name, m_name: v.m_name, l_name: v.l_name, ext_name: v.ext_name })

export function useEmployees() {
    const { isAdmin } = useAuth()
    const [employees, setEmployees] = useState<Employee[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        let active = true
        const columns = isAdmin ? '*' : PUBLIC_COLUMNS
        supabaseRest<Employee[]>(`${EMPLOYEE_TABLE}?select=${columns}&order=f_name.asc`).then(async ({ ok, data }) => {
            if (!active) return
            if (ok && Array.isArray(data)) {
                const rows = await Promise.all(
                    data.map(async (row): Promise<Employee> => {
                        if (!isAdmin) return { ...row, email: '', phone: '' }
                        if (row.phone && !isEncrypted(row.phone)) {
                            // One-time migration: encrypt legacy plain-text phone numbers in the database
                            encryptPhone(row.phone)
                                .then((enc) =>
                                    supabaseRest(`${EMPLOYEE_TABLE}?id=eq.${encodeURIComponent(row.id)}`, {
                                        method: 'PATCH',
                                        body: JSON.stringify({ phone: enc }),
                                    }),
                                )
                                .catch((err) => console.error('Phone migration failed', err))
                            return row
                        }
                        return { ...row, phone: await decryptPhone(row.phone) }
                    }),
                )
                if (!active) return
                setEmployees(sortByFirstName(rows))
            }
            setLoading(false)
        })
        return () => { active = false }
    }, [isAdmin])

    const addEmployee = async (values: EmployeeFormValues) => {
        let phone: string
        try {
            phone = await encryptPhone(values.phone)
        } catch (err) {
            console.error(err)
            notifyTransaction(false, 'Employee added', 'Failed to add employee')
            return
        }
        const { ok, data } = await supabaseRest<Employee[]>(EMPLOYEE_TABLE, {
            method: 'POST',
            headers: { Prefer: 'return=representation' },
            body: JSON.stringify({ ...values, phone }),
        })
        const next: Employee = { id: data?.[0]?.id ?? crypto.randomUUID(), ...values }
        if (!isAdmin) {
            next.email = ''
            next.phone = ''
        }
        setEmployees((prev) => sortByFirstName([...prev, next]))
        notifyTransaction(ok, 'Employee added', 'Failed to add employee')
    }

    const updateEmployee = async (id: string, values: EmployeeFormValues) => {
        let payload: Record<string, string>
        try {
            // Non-admins never see email/phone, so they must never overwrite them
            payload = isAdmin ? { ...values, phone: await encryptPhone(values.phone) } : publicFields(values)
        } catch (err) {
            console.error(err)
            notifyTransaction(false, 'Employee updated', 'Failed to update employee')
            return
        }
        const { ok } = await supabaseRest<Employee[]>(`${EMPLOYEE_TABLE}?id=eq.${encodeURIComponent(id)}`, {
            method: 'PATCH',
            headers: { Prefer: 'return=representation' },
            body: JSON.stringify(payload),
        })
        const changes = isAdmin ? values : publicFields(values)
        setEmployees((prev) => sortByFirstName(prev.map((emp) => (emp.id === id ? { ...emp, ...changes } : emp))))
        notifyTransaction(ok, 'Employee updated', 'Failed to update employee')
    }

    const deleteEmployee = async (id: string) => {
        const { ok } = await supabaseRest<null>(`${EMPLOYEE_TABLE}?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' })
        setEmployees((prev) => prev.filter((emp) => emp.id !== id))
        notifyTransaction(ok, 'Employee deleted', 'Failed to delete employee')
    }

    return { employees, loading, addEmployee, updateEmployee, deleteEmployee }
}