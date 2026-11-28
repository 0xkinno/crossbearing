# Generated label images

These 24 images were made by an image generator. Each carries a signed C2PA manifest from Google that
declares it as AI generated; check any of them with a content credentials viewer. **They are not
photographs and are never counted in the held-out set of real photographs.**

They serve one purpose: to measure how a model reads date lines that are hard in known ways (two dates
on one label, handwriting, stamped metal, an unprinted day and month order). `truth.jsonl` was written
and committed before any model read them. The truth was read by the build agent, not reviewed by a
person. Some images show objects outside the six item classes (smoke alarms, first aid items, gas
cylinders); the item class column is only the hint a run may use and plays no part in scoring.
