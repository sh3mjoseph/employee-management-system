import { useState, type FormEvent } from 'react'
import { Button, CloseButton, Dialog, Field, Input, Portal, SimpleGrid } from '@chakra-ui/react'
import { useAuth } from '@/context/AuthContext'
import { EMPTY_EMPLOYEE_FORM, EMPLOYEE_FIELDS, type Employee, type EmployeeFormValues } from '@/types/employee'

interface EmployeeFormDialogProps {
    open: boolean
    employee: Employee | null
    onClose: () => void
    onSubmit: (values: EmployeeFormValues) => Promise<void>
}

type FieldKey = keyof EmployeeFormValues
type Errors = Partial<Record<FieldKey, string>>

const ADMIN_ONLY_FIELDS: string[] = ['email', 'phone']
const NAME_RE = /^[\p{L}][\p{L}\s.'-]*$/u
const EXT_RE = /^[A-Za-z.]{1,10}$/
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const PHONE_RE = /^(09|\+639)\d{9}$/

function normalize(values: EmployeeFormValues): EmployeeFormValues {
    return {
        f_name: values.f_name.trim(),
        m_name: values.m_name.trim(),
        l_name: values.l_name.trim(),
        ext_name: values.ext_name.trim(),
        email: values.email.trim().toLowerCase(),
        phone: values.phone.replace(/[\s-]/g, ''),
    }
}

function validate(values: EmployeeFormValues, keys: FieldKey[]): Errors {
    const errors: Errors = {}
    for (const key of keys) {
        const value = values[key]
        switch (key) {
            case 'f_name':
            case 'l_name':
                if (!value) errors[key] = `${key === 'f_name' ? 'First' : 'Last'} name is required.`
                else if (value.length > 50) errors[key] = 'Must be 50 characters or fewer.'
                else if (!NAME_RE.test(value)) errors[key] = 'Use letters, spaces, hyphens, apostrophes or periods only.'
                break
            case 'm_name':
                if (value && value.length > 50) errors[key] = 'Must be 50 characters or fewer.'
                else if (value && !NAME_RE.test(value)) errors[key] = 'Use letters, spaces, hyphens, apostrophes or periods only.'
                break
            case 'ext_name':
                if (value && !EXT_RE.test(value)) errors[key] = 'Use letters only, up to 10 characters (e.g. Jr., III).'
                break
            case 'email':
                if (!value) errors[key] = 'Email is required.'
                else if (value.length > 100) errors[key] = 'Must be 100 characters or fewer.'
                else if (!EMAIL_RE.test(value)) errors[key] = 'Enter a valid email address.'
                break
            case 'phone':
                if (!value) errors[key] = 'Phone is required.'
                else if (!PHONE_RE.test(value)) errors[key] = 'Use 09XXXXXXXXX or +639XXXXXXXXX.'
                break
        }
    }
    return errors
}

export default function EmployeeFormDialog({ open, employee, onClose, onSubmit }: EmployeeFormDialogProps) {
    const { isAdmin } = useAuth()
    const [values, setValues] = useState<EmployeeFormValues>(() => (employee ? { f_name: employee.f_name, m_name: employee.m_name, l_name: employee.l_name, ext_name: employee.ext_name, email: employee.email, phone: employee.phone } : EMPTY_EMPLOYEE_FORM))
    const [errors, setErrors] = useState<Errors>({})
    const [saving, setSaving] = useState(false)

    // Non-admins can't view or change email/phone of existing employees, but must enter them when adding new ones
    const visibleFields = EMPLOYEE_FIELDS.filter((field) => isAdmin || !employee || !ADMIN_ONLY_FIELDS.includes(field.key))

    const handleChange = (key: FieldKey, value: string) => {
        setValues((prev) => ({ ...prev, [key]: value }))
        if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }))
    }

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault()
        const cleaned = normalize(values)
        const found = validate(cleaned, visibleFields.map((f) => f.key))
        setErrors(found)
        if (Object.values(found).some(Boolean)) return
        setSaving(true)
        await onSubmit(cleaned)
        setSaving(false)
        onClose()
    }

    return (
        <Dialog.Root open={open} onOpenChange={(details) => { if (!details.open) onClose() }} placement='center'>
            <Portal>
                <Dialog.Backdrop />
                <Dialog.Positioner px='1rem'>
                    <Dialog.Content maxW='32rem' borderRadius='sm'>
                        <form onSubmit={handleSubmit} noValidate>
                            <Dialog.Header>
                                <Dialog.Title fontSize='1.125rem'>{employee ? 'Update Employee' : 'Add Employee'}</Dialog.Title>
                            </Dialog.Header>
                            <Dialog.Body>
                                <SimpleGrid columns={{ base: 1, md: 2 }} gap='0.875rem'>
                                    {visibleFields.map((field) => (
                                        <Field.Root key={field.key} required={field.required} invalid={!!errors[field.key]}>
                                            <Field.Label fontSize='0.8125rem'>{field.label}</Field.Label>
                                            <Input type={field.type ?? 'text'} value={values[field.key]} onChange={(e) => handleChange(field.key, e.target.value)} placeholder={field.placeholder} h='2.5rem' fontSize='0.875rem' />
                                            <Field.ErrorText fontSize='0.75rem'>{errors[field.key]}</Field.ErrorText>
                                        </Field.Root>
                                    ))}
                                </SimpleGrid>
                            </Dialog.Body>
                            <Dialog.Footer gap='0.5rem'>
                                <Button type='button' variant='outline' size='sm' onClick={onClose}>Cancel</Button>
                                <Button type='submit' size='sm' loading={saving}>{employee ? 'Update' : 'Add'}</Button>
                            </Dialog.Footer>
                            <Dialog.CloseTrigger asChild>
                                <CloseButton size='sm' />
                            </Dialog.CloseTrigger>
                        </form>
                    </Dialog.Content>
                </Dialog.Positioner>
            </Portal>
        </Dialog.Root>
    )
}