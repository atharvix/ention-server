const prisma = require('../../config/database');
const { NotFoundError, BadRequestError } = require('../../common/errors');

class CartService {
  async getCart(userId) {
    let cart = await prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            product: {
              include: { inventory: true, variants: true },
            },
          },
        },
      },
    });

    if (!cart) {
      cart = await prisma.cart.create({
        data: { userId },
        include: { items: { include: { product: true } } },
      });
    }

    const subtotal = cart.items.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
    const itemCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);

    return { ...cart, subtotal, itemCount };
  }

  async addItem(userId, productId, quantity, variantId = null) {
    // Validate product exists and is active
    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: {
        inventory: true,
        variants: { where: { id: variantId || undefined } },
      },
    });

    if (!product || !product.isActive || product.deletedAt) {
      throw new NotFoundError('Product not found or unavailable');
    }

    // Check stock
    const inventory = variantId
      ? await prisma.inventory.findFirst({ where: { variantId } })
      : product.inventory;

    if (inventory) {
      const available = inventory.quantity - inventory.reservedQuantity;
      if (available < quantity && !inventory.allowBackorder) {
        throw new BadRequestError(`Only ${available} units available`);
      }
    }

    // Determine price
    let price = Number(product.basePrice);
    if (variantId && product.variants.length > 0) {
      const variant = product.variants[0];
      price = Number(variant.salePrice || variant.price);
    } else if (product.salePrice) {
      price = Number(product.salePrice);
    }

    // Get or create cart
    let cart = await prisma.cart.findUnique({ where: { userId } });
    if (!cart) {
      cart = await prisma.cart.create({ data: { userId } });
    }

    // Upsert cart item
    const existingItem = await prisma.cartItem.findUnique({
      where: {
        cartId_productId_variantId: {
          cartId: cart.id,
          productId,
          variantId: variantId || null,
        },
      },
    });

    if (existingItem) {
      const newQty = existingItem.quantity + quantity;
      // Validate total quantity against stock
      if (inventory) {
        const available = inventory.quantity - inventory.reservedQuantity;
        if (newQty > available && !inventory.allowBackorder) {
          throw new BadRequestError(`Cannot add more than ${available} units`);
        }
      }
      return prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: newQty, price },
      });
    }

    return prisma.cartItem.create({
      data: { cartId: cart.id, productId, variantId, quantity, price },
    });
  }

  async updateItem(userId, cartItemId, quantity) {
    const cart = await prisma.cart.findUnique({ where: { userId } });
    if (!cart) throw new NotFoundError('Cart not found');

    const item = await prisma.cartItem.findFirst({
      where: { id: cartItemId, cartId: cart.id },
    });
    if (!item) throw new NotFoundError('Cart item not found');

    if (quantity <= 0) {
      await prisma.cartItem.delete({ where: { id: cartItemId } });
      return null;
    }

    return prisma.cartItem.update({
      where: { id: cartItemId },
      data: { quantity },
    });
  }

  async removeItem(userId, cartItemId) {
    const cart = await prisma.cart.findUnique({ where: { userId } });
    if (!cart) throw new NotFoundError('Cart not found');

    const item = await prisma.cartItem.findFirst({
      where: { id: cartItemId, cartId: cart.id },
    });
    if (!item) throw new NotFoundError('Cart item not found');

    await prisma.cartItem.delete({ where: { id: cartItemId } });
  }

  async clearCart(userId) {
    const cart = await prisma.cart.findUnique({ where: { userId } });
    if (!cart) return;
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
  }
}

module.exports = new CartService();
