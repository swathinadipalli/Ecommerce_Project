import json, urllib.request, urllib.error, uuid
B = "http://localhost:8080/api"
RUN = uuid.uuid4().hex[:8]
ADA = "ada-" + RUN + "@example.com"
BOB = "bob-" + RUN + "@example.com"
P = F = 0
def call(method, path, body=None, token=None, raw=False):
    req = urllib.request.Request(B + path, method=method)
    req.add_header("Content-Type", "application/json")
    if token: req.add_header("Authorization", "Bearer " + token)
    data = json.dumps(body).encode() if body is not None else None
    try:
        with urllib.request.urlopen(req, data) as r:
            txt = r.read().decode()
            return r.status, (txt if raw else (json.loads(txt) if txt else None))
    except urllib.error.HTTPError as e:
        txt = e.read().decode()
        try: return e.code, json.loads(txt)
        except Exception: return e.code, txt
def chk(name, got, want):
    global P, F
    if got == want: P += 1; print("  ok   " + name)
    else: F += 1; print("  FAIL %s (got %r want %r)" % (name, got, want))
def sec(t): print("== " + t + " ==")

BASE_STOCK_6 = call("GET","/products/6")[1]["stock"]

sec("catalogue")
chk("categories", len(call("GET","/products/categories")[1]), 7)
chk("brands>5", len(call("GET","/products/brands")[1]) > 5, True)
chk("search apple", call("GET","/products?q=apple")[1]["totalElements"], 3)
chk("deals filter", call("GET","/products?deals=true&size=48")[1]["totalElements"] > 10, True)
chk("category Books", call("GET","/products?category=Books")[1]["totalElements"], 9)
chk("sort price_asc", call("GET","/products?sort=price_asc&size=1")[1]["content"][0]["title"], "2023 Guide to the Night Sky")
chk("brand filter", call("GET","/products?brand=Apple")[1]["totalElements"], 3)
chk("inStock filter", call("GET","/products?inStock=true&size=48")[1]["totalElements"], 31)
chk("related", len(call("GET","/products/1/related")[1]), 2)
chk("gallery images", len(call("GET","/products/1")[1]["images"]), 5)
chk("discount pct", call("GET","/products/6")[1]["discountPercent"], 38)
rv1 = call("GET","/products/1/reviews")[1]
chk("reviews public", rv1["total"] > 0, True)
chk("breakdown sums to total", sum(rv1["breakdown"].values()), rv1["total"])
chk("written reviews match count", len(rv1["reviews"]), rv1["total"])
chk("average within range", 1.0 <= rv1["average"] <= 5.0, True)
chk("404 product", call("GET","/products/9999")[0], 404)

sec("auth")
st, reg = call("POST","/auth/register", {"name":"Ada Lovelace","email":ADA,"password":"secret1"})
T = reg["token"]
chk("register 201", st, 201)
chk("role USER", reg["user"]["role"], "USER")
chk("dup email", call("POST","/auth/register", {"name":"x","email":ADA,"password":"secret1"})[0], 400)
chk("bad login", call("POST","/auth/login", {"email":ADA,"password":"nope"})[0], 401)
chk("validation msg", call("POST","/auth/register", {"name":"","email":"bad","password":"1"})[1]["details"]["email"], "Enter a valid email address")
chk("me", call("GET","/auth/me", token=T)[1]["email"], ADA)

sec("profile")
chk("update", call("PUT","/profile", {"name":"Ada L","phone":"555-0100"}, T)[1]["phone"], "555-0100")
chk("bad phone", call("PUT","/profile", {"name":"Ada","phone":"abc"}, T)[0], 400)
chk("wrong pw", call("PUT","/profile/password", {"currentPassword":"wrong","newPassword":"secret2"}, T)[1]["message"], "Your current password is incorrect")
chk("same pw", call("PUT","/profile/password", {"currentPassword":"secret1","newPassword":"secret1"}, T)[1]["message"], "The new password must be different from the current one")

sec("addresses")
a1 = call("POST","/addresses", {"fullName":"Ada L","phone":"5550100","line1":"12 Analytical Way","city":"London","state":"Greater London","postalCode":"NW1 4RY","country":"United Kingdom","type":"HOME","defaultAddress":False}, T)[1]
chk("first is default", a1["defaultAddress"], True)
a2 = call("POST","/addresses", {"fullName":"Ada Work","phone":"5550101","line1":"1 Office Rd","city":"London","state":"Greater London","postalCode":"EC1A","country":"United Kingdom","type":"WORK","defaultAddress":True}, T)[1]
addrs = call("GET","/addresses", token=T)[1]
chk("exactly one default", sum(1 for a in addrs if a["defaultAddress"]), 1)
chk("new one is default", a2["id"], [a["id"] for a in addrs if a["defaultAddress"]][0])
chk("validation", call("POST","/addresses", {"fullName":"","phone":"x","line1":"","city":"","state":"","postalCode":"","country":""}, T)[0], 400)
chk("set default back", call("PATCH","/addresses/%d/default" % a1["id"], None, T)[1]["defaultAddress"], True)

sec("cart")
chk("add", call("POST","/cart", {"productId":6,"quantity":2}, T)[1]["itemCount"], 2)
call("POST","/cart", {"productId":23,"quantity":1}, T)
c = call("GET","/cart", token=T)[1]
chk("subtotal", c["subtotal"], 60.98)
chk("free shipping", c["freeShipping"], True)
chk("shipping 0", c["shippingFee"], 0)
chk("tax 8%", c["tax"], 4.88)
chk("total", c["total"], 65.86)
chk("qty cap", call("POST","/cart", {"productId":5,"quantity":99}, T)[0], 400)
chk("over stock", "left in stock" in call("POST","/cart", {"productId":5,"quantity":7}, T)[1]["message"], True)
chk("save for later", len(call("POST","/cart/23/save-for-later", None, T)[1]["savedForLater"]), 1)
chk("cart shrinks", len(call("GET","/cart", token=T)[1]["items"]), 1)
chk("move back", len(call("POST","/cart/saved/23/move-to-cart", None, T)[1]["items"]), 2)
chk("set qty 0 removes", len(call("PATCH","/cart/23", {"quantity":0}, T)[1]["items"]), 1)
sub = call("GET","/cart", token=T)[1]
chk("below threshold ships", sub["shippingFee"], 0 if sub["subtotal"] >= 50 else 4.99)

sec("wishlist")
chk("empty initially", call("GET","/wishlist", token=T)[1], [])
chk("add returns 201", call("POST","/wishlist/11", None, T)[0], 201)
wl = call("GET","/wishlist", token=T)[1]
chk("item listed", len(wl), 1)
chk("full product payload", wl[0]["title"], call("GET","/products/11")[1]["title"])
chk("gallery included", len(wl[0]["images"]) >= 1, True)
chk("rating fields present", "ratingCount" in wl[0] and "avgRating" in wl[0], True)
chk("adding twice is harmless", call("POST","/wishlist/11", None, T)[0], 201)
chk("still one item", len(call("GET","/wishlist", token=T)[1]), 1)
chk("remove", call("DELETE","/wishlist/11", None, T)[0], 200)
chk("empty again", call("GET","/wishlist", token=T)[1], [])
chk("wishlist needs auth", call("GET","/wishlist")[0], 401)

sec("checkout")
st, o = call("POST","/orders", {"addressId":a2["id"],"paymentMethod":"CARD","cardNumber":"4111111111111111","cardExpiry":"12/28","cardCvv":"123","cardName":"Ada L"}, T)
chk("created 201", st, 201)
chk("status PLACED", o["status"], "PLACED")
chk("order number", o["orderNumber"].startswith("ORD-"), True)
chk("card last4", o["cardLast4"], "1111")
chk("card brand", o["cardBrand"], "Visa")
chk("no PAN in payload", "4111111111111111" in json.dumps(o), False)
chk("work address used", o["postalCode"], "EC1A")
chk("estimated delivery", o["estimatedDelivery"] is not None, True)
chk("totals add up", round(o["subtotal"]+o["shippingFee"]+o["tax"],2), o["total"])
chk("timeline seeded", len(o["timeline"]), 1)
chk("cart emptied", len(call("GET","/cart", token=T)[1]["items"]), 0)
chk("stock down", call("GET","/products/6")[1]["stock"], BASE_STOCK_6 - 2)
chk("empty cart", call("POST","/orders", {"addressId":a2["id"],"paymentMethod":"CASH_ON_DELIVERY"}, T)[1]["message"], "Your cart is empty")
chk("card required", call("POST","/orders", {"addressId":a2["id"],"paymentMethod":"CARD"}, T)[0], 400)

sec("reviews")
r = call("POST","/products/6/reviews", {"rating":5,"title":"Great","comment":"Works well"}, T)[1]
chk("verified purchase", r["verifiedPurchase"], True)
chk("dup blocked", "already reviewed" in call("POST","/products/6/reviews", {"rating":3}, T)[1]["message"], True)
chk("unbought not verified", call("POST","/products/2/reviews", {"rating":4}, T)[1]["verifiedPurchase"], False)
chk("rating range", call("POST","/products/3/reviews", {"rating":9}, T)[0], 400)
chk("breakdown 5 rows", len(call("GET","/products/6/reviews")[1]["breakdown"]), 5)
chk("edit own", call("PUT","/products/6/reviews", {"rating":4,"comment":"Edited"}, T)[1]["rating"], 4)
chk("avg recalculated", call("GET","/products/2")[1]["ratingCount"] >= 1, True)
chk("mine flag", call("GET","/products/6/reviews", token=T)[1]["reviews"][0]["mine"], True)
chk("anon canReview false", call("GET","/products/6/reviews")[1]["canReview"], False)
chk("delete own", call("DELETE","/products/2/reviews", None, T)[0], 204)

sec("orders")
chk("list", len(call("GET","/orders", token=T)[1]), 1)
chk("detail", call("GET","/orders/%d" % o["id"], token=T)[1]["orderNumber"], o["orderNumber"])
chk("cancel", call("POST","/orders/%d/cancel" % o["id"], None, T)[1]["status"], "CANCELLED")
chk("stock restored", call("GET","/products/6")[1]["stock"], BASE_STOCK_6)
chk("double cancel", call("POST","/orders/%d/cancel" % o["id"], None, T)[0], 400)

sec("isolation")
T2 = call("POST","/auth/register", {"name":"Bob","email":BOB,"password":"secret1"})[1]["token"]
chk("others order 404", call("GET","/orders/%d" % o["id"], token=T2)[0], 404)
chk("others address 404", call("DELETE","/addresses/%d" % a1["id"], None, T2)[0], 404)
chk("anon cart 401", call("GET","/cart")[0], 401)

sec("admin")
AT = call("POST","/auth/login", {"email":"admin@amazonclone.local","password":"admin12345"})[1]["token"]
chk("user blocked 403", call("GET","/admin/stats", token=T)[0], 403)
stats = call("GET","/admin/stats", token=AT)[1]
chk("products count", stats["products"] >= 31, True)
chk("lowStock present", "lowStock" in stats, True)
chk("ordersByStatus", stats["ordersByStatus"]["CANCELLED"] >= 1, True)
users = call("GET","/admin/users", token=AT)[1]
chk("users listed", len(users) >= 3, True)
chk("order count per user", [u["orderCount"] for u in users if u["email"]==ADA][0], 1)
admin_id = [u["id"] for u in users if u["email"]=="admin@amazonclone.local"][0]
chk("self demote blocked", call("PATCH","/admin/users/%d/role" % admin_id, {"role":"USER"}, AT)[1]["message"], "You cannot remove your own admin access")
other_id = [u["id"] for u in users if u["email"]==BOB][0]
chk("promote other", call("PATCH","/admin/users/%d/role" % other_id, {"role":"ADMIN"}, AT)[1]["role"], "ADMIN")
chk("demote other", call("PATCH","/admin/users/%d/role" % other_id, {"role":"USER"}, AT)[1]["role"], "USER")
np = call("POST","/admin/products", {"title":"Test Widget","category":"Home","price":9.99,"stock":3,"images":["/uploads/product_0.jpg"],"brand":"Acme"}, AT)[1]
chk("create product", np["title"], "Test Widget")
chk("oldPrice sanity", call("POST","/admin/products", {"title":"Bad","category":"Home","price":50,"oldPrice":10,"stock":1}, AT)[1]["message"], "The old price cannot be lower than the current price")
chk("update product", call("PUT","/admin/products/%d" % np["id"], {"title":"Test Widget 2","category":"Home","price":12.0,"stock":5,"images":[]}, AT)[1]["title"], "Test Widget 2")
chk("delete product", call("DELETE","/admin/products/%d" % np["id"], None, AT)[0], 204)
chk("all orders", len(call("GET","/admin/orders", token=AT)[1]) >= 1, True)
chk("illegal transition", "cannot move" in call("PATCH","/admin/orders/%d/status" % o["id"], {"status":"SHIPPED"}, AT)[1]["message"], True)

print()
print("PASS=%d FAIL=%d" % (P, F))
