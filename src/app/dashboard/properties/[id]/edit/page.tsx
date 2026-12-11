import PropertyEditor from '@/components/broker/PropertyEditor'
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ step?: string }>
}) {
  const { id } = await params
  const step = Number((await searchParams).step) || 1
  return <PropertyEditor key={id} id={id} initialStep={step - 1} />
}
