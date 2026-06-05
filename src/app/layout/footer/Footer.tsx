import { LinkProps } from 'next/link'

import NavLink from '~/components/nav-link/NavLink'

const MENU_POLICY: { href: LinkProps<string>['href']; label: string }[] = [
    {
        href: '/policy',
        label: 'Lộ trình',
    },
    {
        href: '/terms',
        label: 'Hệ sinh thái',
    },
    {
        href: '/policy',
        label: 'Riêng tư',
    },
    {
        href: '/terms',
        label: 'Điều khoản',
    },
    {
        href: '/terms',
        label: 'Hỗ trợ',
    },
]

const Footer = () => {
    return (
        <div className="mt-10 flex items-center justify-between bg-[#ECEEF0] p-10">
            <div>
                <h3 className="text-2xl leading-8 font-bold">H9N Learning</h3>
                <p className="mt-1 text-sm">
                    © {new Date().getFullYear()} H9N Learning. Được xây dựng cho giáo dục hiệu suất cao.
                </p>
            </div>

            <div className="flex gap-4">
                {MENU_POLICY.map((item, index) => (
                    <NavLink
                        key={index}
                        href={item.href}
                        className="text-sm font-medium text-[#45464D] hover:text-black hover:underline"
                        activeClassName="underline text-black"
                    >
                        {item.label}
                    </NavLink>
                ))}
            </div>
        </div>
    )
}

export default Footer
