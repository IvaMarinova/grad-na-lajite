'use client'

import { CloseCircle, DiscountVoucherIcon, MinusIcon, PlusIcon } from '@/assets/icons'
import { useAppDispatch, useAppSelector } from '@/hooks/redux-hooks'
import { useCheckout } from '@/hooks/useCheckout'
import { Media } from '@/payload-types'
import {
  removeOrderQuantity,
  addOrderQuantity,
  setCheckoutFormData,
} from '@/store/features/checkout'
import React, { useEffect, useRef, useState, useTransition } from 'react'
import { GenericButton, GenericHeading, GenericImage, GenericParagraph } from '../Generic'
import Link from 'next/link'
import { validateDiscountCode } from '@/action/discountCode/validateAndPreviewDiscountCode'
import { roundMoney } from '@/utils/roundMoney'
import { useSearchParams } from 'next/navigation'

export const errorCodes = {
  INVALID_CODE: 'Невалиден код',
  TOO_MANY_ATTEMPTS_TRY_LATER: 'Твърде много опити, пробвайте отново по-късно',
  CODE_NOT_FOUND: 'Кодът не е намерен',
  CODE_INACTIVE: 'Кодът не е активен',
  CODE_NOT_STARTED_YET: 'Кодът не е започнат',
  CODE_EXPIRED: 'Кодът е изтекъл',
  CODE_GLOBAL_LIMIT_REACHED: 'Глобалният лимит за кодът е достигнат',
  USER_IDENTIFICATION_REQUIRED: 'Потребителят трябва да се идентифицира',
  CODE_USER_LIMIT_REACHED: 'Лимитът за потребителят е достигнат',
}

export const getErrorCodeMessage = (code: string): string =>
  errorCodes[code as keyof typeof errorCodes]

const CheckoutAside = () => {
  const dispatch = useAppDispatch()
  const couriers = useAppSelector((state) => state.checkout.shippingOptions)
  const courier = useAppSelector((state) => state.checkout.checkoutFormData.shipping)
  const user = useAppSelector((state) => state.root.user)
  const checkOutFormData = useAppSelector((state) => state.checkout.checkoutFormData)
  const [pending, start] = useTransition()
  const [startVoucherCodeAnimation, setVoucherCodeAnimation] = useState(false)
  const [codeError, setCodeError] = useState<string | null>(null)
  const searchParams = useSearchParams()

  const innerActiveShipping = useAppSelector(
    (state) => state.checkout.checkoutFormData.innerShipping,
  )
  const formData = useAppSelector((state) => state.checkout.checkoutFormData)
  const { calculateTotalPrice, calculateRemainSum, calculateTotalPriceWithoutDiscount } =
    useCheckout()
  const products = useAppSelector((state) => state.checkout.products)

  const [formValues, setFormValues] = useState(() => {
    const voucherCode = searchParams.get('voucher-code')
    if (!!voucherCode) {
      return { code: voucherCode }
    }

    return { code: '' }
  })

  useEffect(() => {
    if (!formData.email) return

    setVoucherCodeAnimation(true)
  }, [formData.email])

  // Код от линка (напр. ?voucher-code=TAMNORID15 от Instagram) се прилага сам при отваряне,
  // без човек да натиска „Приложи“. Ако кодът вече не важи (стар линк, изтекъл код),
  // полето остава празно и не показваме грешка - клиентът просто плаща цената.
  const linkCodeTried = useRef(false)
  const linkCode = searchParams.get('voucher-code')
  const hasAppliedCode = Boolean(checkOutFormData.discountCode?.code)
  useEffect(() => {
    if (linkCodeTried.current || !linkCode || hasAppliedCode) return
    linkCodeTried.current = true

    validateDiscountCode(linkCode, checkOutFormData.email ?? null, user?.id ?? null).then(
      (result) => {
        if (result.ok) {
          dispatch(
            setCheckoutFormData({
              discountCode: {
                discountCodeId: result.discountCodeId,
                code: result.normalizedCode,
                discountType: result.discountType,
                discountValue: result.discountValue,
              },
            }),
          )
        } else {
          setFormValues({ code: '' })
        }
      },
    )
  }, [linkCode, hasAppliedCode, checkOutFormData.email, user?.id, dispatch])

  // Кодът може да се приложи преди данните за контакт, за да се види цената веднага.
  // Щом клиентът попълни имейла, кодът се проверява отново - например дали вече
  // не е използван от същия човек. Ако не важи, махаме го и показваме защо.
  const appliedCode = checkOutFormData.discountCode?.code
  useEffect(() => {
    if (!formData.email || !appliedCode) return

    let cancelled = false
    validateDiscountCode(appliedCode, formData.email, user?.id ?? null).then((result) => {
      if (cancelled || result.ok) return
      dispatch(setCheckoutFormData({ discountCode: null }))
      setFormValues({ code: appliedCode })
      setCodeError(getErrorCodeMessage(result.reason))
    })

    return () => {
      cancelled = true
    }
  }, [formData.email, appliedCode, user?.id, dispatch])

  const calculateShippingPrice = (shippingName: 'econt' | 'speedy' | 'boxnow') => {
    if (!shippingName) return 0

    let method = 'locker'
    if (formData.shipping !== 'boxnow' && innerActiveShipping?.includes('office')) method = 'office'
    if (formData.shipping !== 'boxnow' && innerActiveShipping?.includes('address'))
      method = 'address'

    const match = couriers.find((item) => {
      return item.courier_code === shippingName && item.method === method
    })
    let shippingPrice = match?.base_fee || 0

    if (match?.free_shipping) {
      return (shippingPrice = 0)
    }
    const isEnoughForFreeShipping =
      !!match?.free_over_amount && calculateTotalPriceWithoutDiscount() >= match?.free_over_amount
    if (isEnoughForFreeShipping) {
      return (shippingPrice = 0)
    }
    return shippingPrice
  }

  const shippingText =
    calculateShippingPrice(courier as 'econt' | 'speedy' | 'boxnow') === 0
      ? 'безплатна доставка'
      : `+ ${calculateShippingPrice(courier as 'econt' | 'speedy' | 'boxnow')}€`

  const calculateTotalPriceWithShipping = () => {
    let total = calculateTotalPrice()
    if (shippingText !== 'безплатна доставка') {
      total += calculateShippingPrice(courier as 'econt' | 'speedy' | 'boxnow')
    }
    return total
  }

  const checkDiscountCodeHandler = async () => {
    setCodeError(null)
    if (!formValues.code) return

    start(async () => {
      const result = await validateDiscountCode(
        formValues.code,
        checkOutFormData.email ?? null,
        user?.id ?? null,
      )

      console.log(result, 'result')

      if (result.ok) {
        dispatch(
          setCheckoutFormData({
            discountCode: {
              discountCodeId: result.discountCodeId,
              code: result.normalizedCode,
              discountType: result.discountType,
              discountValue: result.discountValue,
            },
          }),
        )
      }

      console.log(result.ok, 'result.ok')

      if (result.ok === false) {
        setCodeError(getErrorCodeMessage(result.reason))
      }
    })
  }

  // const calculateProductsDiscountPrice = (productsPrice: number) => {
  //   if (checkOutFormData.discountCode?.code) {
  //     if (checkOutFormData.discountCode?.discountType === 'percent') {
  //       return productsPrice * (1 - checkOutFormData.discountCode?.discountValue / 100)
  //     } else {
  //       return productsPrice - checkOutFormData.discountCode?.discountValue
  //     }
  //   } else return productsPrice
  // }

  const sumWithoutDiscount = products.reduce(
    (acc, { price, orderQuantity }) => acc + price * orderQuantity,
    0,
  )

  const discountAmount = checkOutFormData.discountCode?.discountCodeId
    ? checkOutFormData.discountCode.discountType === 'percent'
      ? roundMoney((sumWithoutDiscount * checkOutFormData.discountCode.discountValue) / 100)
      : checkOutFormData.discountCode.discountValue
    : null

  const productsContent = products.map((product) => {
    const media = product?.mediaArray?.[0].file as Media

    return (
      <li key={product.id} className="w-full p-3">
        <article
          className="w-full flex flex-col md:flex-row bg-purpleBackground items-center relative
        border-[1px] border-primaryYellow rounded-[16px]"
        >
          <div className="w-full md:w-[50%] md:min-w-[50%] p-2 rounded-[12px] overflow-hidden">
            <GenericImage
              src={media.url as string}
              alt={media.alt}
              fill={true}
              wrapperClassName="w-full max-w-[150px] mx-auto md:max-w-[unset] aspect-square relative rounded-[12px] overflow-hidden"
              imageClassName="w-full h-full object-contain"
            />
          </div>
          <div className="w-full md:w-[50%] md:min-w-[50%] flex flex-col gap-4 md:gap-6 lg:px-4">
            <GenericHeading
              fontStyle="font-georgia font-[700]"
              headingType="h2"
              textColor="text-white"
              extraClass="text-center"
            >
              <h3>{product.title}</h3>
            </GenericHeading>

            <div className="flex justify-center items-center gap-3">
              <button
                className="p-2 max-w-[32px] max-h-[32px] lg:max-w-[48px] lg:max-h-[48px] flex justify-center items-center rounded-full border-[1px] border-primaryYellow
                  disabled:opacity-50 disabled:cursor-not-allowed"
                onClick={() => dispatch(removeOrderQuantity({ id: product.id }))}
                disabled={product.orderQuantity === 1}
                aria-label="Премахни единица"
                title="Премахни единица"
                aria-disabled={product.orderQuantity === 1}
              >
                <MinusIcon />
              </button>

              <div className="border-[1px] bg-brown border-primaryYellow bg-primaryYellow px-3 py-[3px] flex justify-center items-center">
                <GenericParagraph
                  fontStyle="font-georgia font-[400]"
                  pType="large"
                  extraClass="text-center !text-purpleLight"
                >
                  {product.orderQuantity}
                </GenericParagraph>
              </div>

              <button
                className="p-2 max-w-[32px] max-h-[32px] lg:max-w-[48px] lg:max-h-[48px] flex justify-center items-center rounded-full border-[1px] border-primaryYellow"
                onClick={() => {
                  dispatch(addOrderQuantity({ id: product.id }))
                }}
                aria-label="Добави единица"
                title="Добави единица"
                aria-disabled={false}
                disabled={false}
              >
                <PlusIcon />
              </button>
            </div>

            <div className="flex flex-col">
              <GenericParagraph
                fontStyle="custom"
                pType="regular"
                textColor="text-primaryYellow"
                extraClass="font-georgia font-[700] text-center"
              >
                <>
                  <span className="text-white/90">Цена артикули: </span>
                  {(product.price! * product.orderQuantity).toFixed(2)}€
                </>
              </GenericParagraph>

              {!!courier && (
                <GenericParagraph
                  fontStyle="custom"
                  pType="regular"
                  textColor="text-primaryYellow"
                  extraClass="font-georgia font-[700] text-center"
                >
                  <>
                    <span className="text-white/90">Цена за доставка: </span>
                    {shippingText}
                  </>
                </GenericParagraph>
              )}

              {!!courier && (
                <GenericParagraph
                  fontStyle="custom"
                  pType="large"
                  textColor="text-primaryYellow"
                  extraClass="font-georgia font-[700] text-center"
                >
                  <>
                    <span className="text-white/90">Цена за плащане: </span>
                    {calculateTotalPriceWithShipping().toFixed(2)}€
                  </>
                </GenericParagraph>
              )}
            </div>

            {!checkOutFormData.discountCode?.code ? (
              <div
                className={`w-full flex flex-col items-center gap-2 px-2 pt-2 md:py-2
              ${formData.email ? 'pb-6' : 'pb-12'}
              `}
              >
                <div className="relative w-full overflow-hidden">
                  <div
                    className={`absolute left-0 top-[-32px] bottom-[-20px] w-[40px] bg-[#2e1a47] rotate-[45deg] z-[0] translate-x-[-100px]
                      transition-[transform] duration-1000 ease-in-out
                  ${startVoucherCodeAnimation && 'translate-x-[500px] md:translate-x-[550px]'}
                  `}
                  ></div>
                  <input
                    name={'code'}
                    type={'text'}
                    placeholder={'Въведи код'}
                    value={formValues.code}
                    onChange={(e) => setFormValues({ ...formValues, code: e.target.value })}
                    className={`w-full relative z-[2] md:w-[227.5px] 3xl:w-full rounded-[12px] bg-transparent focus:outline focus:outline-1 focus:outline-white p-3 font-georgia font-[400]
                   !text-white outline-none placeholder:text-white/80 border-[1px] border-white`}
                    maxLength={50}
                  />
                </div>
                <div className="relative w-full">
                  <GenericButton
                    click={checkDiscountCodeHandler}
                    variant="primary"
                    styleClass="!py-[10px] w-full"
                    disabled={!formValues.code || pending}
                  >
                    {pending ? 'проверка....' : 'приложи'}
                  </GenericButton>
                  {codeError && (
                    <div className="absolute bottom-0 left-0 translate-y-[120%]">
                      <GenericParagraph
                        pType="custom"
                        extraClass="pl-1 !leading-[110%] text-[14px] text-red-500"
                      >
                        {codeError}
                      </GenericParagraph>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="w-full flex flex-col justify-evenly p-2">
                <div className="w-fit px-2 py-1 mx-auto rounded-[12px] flex justify-center items-center bg-[#2e1a47]">
                  <div className="size-8 flex justify-center items-center translate-y-[-2px]">
                    <DiscountVoucherIcon />
                  </div>
                  <p className="mx-auto text-[18px] md:text-[24px] text-white ">
                    <span className="text-white">
                      {checkOutFormData.discountCode?.code} (-
                      {checkOutFormData.discountCode?.discountValue}
                      {checkOutFormData.discountCode?.discountType === 'percent' ? '%' : '€'})
                    </span>
                  </p>
                  <button
                    className="ml-2 size-7 flex justify-center items-center translate-y-[-2px]"
                    onClick={() => {
                      dispatch(setCheckoutFormData({ discountCode: null }))
                      setFormValues({ ...formValues, code: '' })
                    }}
                  >
                    <CloseCircle />
                  </button>
                </div>
                <p className="mx-auto text-[20px] md:text-[28px] text-white ">
                  Спестяваш:&nbsp;
                  <span className="text-primaryYellow">{discountAmount?.toFixed(2)} €</span>
                </p>
              </div>
            )}
          </div>
        </article>
      </li>
    )
  })

  const remain = Number(calculateRemainSum().toFixed(2))

  return (
    <div className="lg:fixed lg:top-[170px] lg:rounded-[16px] lg:right-4 w-full lg:max-w-[50%] bg-purpleLight REF_CHECKOUT_ASIDE">
      <div className="w-full flex relative justify-center items-center py-2">
        <GenericParagraph
          fontStyle="custom"
          pType="custom"
          textColor="text-primaryYellow"
          extraClass="text-[22px] md:text-[24px] leading-[150%] tracking-[0.01em] font-georgia font-[700]"
        >
          Твоята количка
        </GenericParagraph>
      </div>
      <div className="w-full flex justify-center bg-purpleDark items-center py-4 border-t-[1px] border-b-[1px] border-white/20">
        <GenericParagraph
          fontStyle="font-georgia font-[400]"
          pType="regular"
          textColor="text-white"
          extraClass="px-1 text-center"
        >
          {remain < 0 ? (
            <span className="uppercase">Доставката е безплатна!</span>
          ) : (
            <>
              {/* Добави артикули за още {calculateRemainSum().toFixed(2)}лв{' '} */}
              Добави още за {Number(calculateRemainSum()).toFixed(2).replace('.', ',')} € и
              доставката е безплатна
            </>
          )}
        </GenericParagraph>
      </div>

      <div className="flex-1 bg-purpleLight overflow-y-auto">
        {products.length === 0 ? (
          <GenericParagraph
            fontStyle="font-georgia font-[400]"
            pType="regular"
            textColor="text-white"
            extraClass="text-center py-4"
          >
            Количката ти е празна
          </GenericParagraph>
        ) : (
          <ul className="w-full flex flex-col">{productsContent}</ul>
        )}
      </div>

      <div className="w-full py-2 px-4 bg-black/20">
        <Link href="/checkout">
          <div
            className="w-full rounded-[24px] flex  justify-between items-center py-4 px-2
          [&>div>div>svg]:hover:animate-bounce disabled:cursor-not-allowed disabled:opacity-50
          "
          >
            <div className="flex justify-center items-center">
              <GenericParagraph
                fontStyle="custom"
                pType="regular"
                textColor="text-primaryYellow"
                extraClass="font-georgia font-[700]"
              >
                Всичко:
              </GenericParagraph>
            </div>

            <div className="flex justify-center items-center">
              <GenericParagraph
                fontStyle="custom"
                pType="regular"
                textColor="text-primaryYellow"
                extraClass="font-georgia font-[700]"
              >
                {/* calculateTotalPrice().toFixed(2)} лв */}
                {calculateTotalPriceWithShipping().toFixed(2)}€
              </GenericParagraph>
            </div>
          </div>
        </Link>
      </div>
    </div>
  )
}

export default CheckoutAside
