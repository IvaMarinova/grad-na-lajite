'use client'

import React from 'react'
import { GenericImage, GenericParagraph } from '../Generic'
import { ArrowIcon, CloseCircle, DeleteIcon, MinusIcon, PlusIcon } from '@/assets/icons'
import { useAppDispatch, useAppSelector } from '@/hooks/redux-hooks'
import {
  addOrderQuantity,
  removeOrderQuantity,
  setShoppingCardOpen,
} from '@/store/features/checkout'
import { useCheckout } from '@/hooks/useCheckout'
import { Media } from '@/payload-types'
import { COLORS } from '@/cssVariables'
import Link from 'next/link'

const ShoppingCardAside = () => {
  const dispatch = useAppDispatch()
  const { calculateTotalPrice, calculateRemainSum, removeFromCartFullProcess } = useCheckout()
  const shoppingCardOpen = useAppSelector((state) => state.checkout.shoppingCardOpen)
  const products = useAppSelector((state) => state.checkout.products)

  const productsContent = products.map((product) => {
    const media = product?.mediaArray?.[0].file as Media

    return (
      <li key={product.id} className="w-full p-3">
        <article
          className="w-full flex flex-col md:flex-row bg-purpleBackground items-center relative 
        border-[1px] border-primaryYellow rounded-[16px]"
        >
          <div className="absolute right-2 top-2 z-[3]">
            <button
              className="w-[32px] h-[32px] flex justify-center items-center hover:opacity-50 transition-opacity duration-500 ease-in-out"
              aria-label="Премахни артикул"
              onClick={() => {
                removeFromCartFullProcess(product)
              }}
            >
              <DeleteIcon />
            </button>
          </div>
          <div className="w-full md:w-[30%] md:min-w-[30%] p-2 rounded-[12px] overflow-hidden">
            <GenericImage
              src={media.url as string}
              alt={media.alt}
              fill={true}
              wrapperClassName="w-full max-w-[150px] mx-auto md:max-w-[unset] aspect-square relative rounded-[12px] overflow-hidden"
              imageClassName="w-full h-full object-contain"
            />
          </div>
          <div className="w-full md:w-[70%] md:min-w-[70%] flex flex-col">
            <GenericParagraph
              fontStyle="font-georgia font-[400]"
              pType="large"
              textColor="text-white"
              extraClass="line-clamp-3 min-h-[54px] md:min-h-[72px] pt-3 text-center md:text-left md:max-w-[80%] max-w-[95%] mx-auto md:mx-[unset] md:pl-2"
            >
              <h3>{product.title}</h3>
            </GenericParagraph>

            <div className="mt-auto flex justify-between items-center px-2 py-3">
              <div className="flex justify-center items-center gap-3">
                <button
                  className="p-2 max-w-[32px] max-h-[32px] flex justify-center items-center rounded-full border-[1px] border-primaryYellow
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
                    pType="regular"
                    extraClass="text-center !text-purpleLight"
                  >
                    {product.orderQuantity}
                  </GenericParagraph>
                </div>

                <button
                  className="p-2 max-w-[32px] max-h-[32px] flex justify-center items-center rounded-full border-[1px] border-primaryYellow"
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

              <div>
                <GenericParagraph
                  fontStyle="custom"
                  pType="regular"
                  textColor="text-primaryYellow"
                  extraClass="font-georgia font-[700]"
                >
                  <>
                    {/* {(product.price! * product.orderQuantity).toFixed(2)} лв. ( */}
                    {(product.price! * product.orderQuantity).toFixed(2)}€
                  </>
                </GenericParagraph>
              </div>
            </div>
          </div>
        </article>
      </li>
    )
  })

  const remain = Number(calculateRemainSum().toFixed(2))

  return (
    <aside
      className={`fixed top-0 bottom-0 right-0 w-full max-w-[500px] bg-purpleBackground z-[12] flex flex-col
        transition-transform duration-500 ease-in-out
        ${shoppingCardOpen ? 'translate-x-0' : 'translate-x-[100%]'}`}
    >
      <div className="w-full flex relative justify-center items-center py-4">
        <GenericParagraph
          fontStyle="custom"
          pType="custom"
          textColor="text-primaryYellow"
          extraClass="text-[22px] md:text-[24px] leading-[150%] tracking-[0.01em] font-georgia font-[700]"
        >
          Твоята количка
        </GenericParagraph>

        <button
          className="absolute right-4 top-[50%] translate-y-[-50%] flex justify-center items-center w-[24px] h-[24px]"
          onClick={() => {
            dispatch(setShoppingCardOpen(false))
          }}
          aria-label="Затвори количката"
          title="Затвори количката"
          aria-disabled={false}
          disabled={false}
        >
          <CloseCircle />
        </button>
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
              {/* {calculateRemainSum().toFixed(2)}лв{' '} */}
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
          <button
            className="w-full rounded-[24px] flex  justify-between items-center py-4 px-2
          [&>div>div>svg]:hover:animate-bounce disabled:cursor-not-allowed disabled:opacity-50
          "
            aria-label="Към поръчка"
            disabled={products.length === 0}
          >
            <div className="flex justify-center items-center">
              <GenericParagraph
                fontStyle="custom"
                pType="regular"
                textColor="text-primaryYellow"
                extraClass="font-georgia font-[700]"
              >
                Към поръчка
              </GenericParagraph>

              <div className="w-[20px] h-[20px] flex justify-center items-center ml-1">
                <ArrowIcon color={COLORS.primaryYellow} />
              </div>
            </div>

            <div className="flex justify-center items-center">
              <GenericParagraph
                fontStyle="custom"
                pType="regular"
                textColor="text-primaryYellow"
                extraClass="font-georgia font-[700]"
              >
                {/* calculateTotalPrice().toFixed(2)} лв  */}
                {calculateTotalPrice().toFixed(2)}€
              </GenericParagraph>
            </div>
          </button>
        </Link>
      </div>
    </aside>
  )
}

export default ShoppingCardAside
